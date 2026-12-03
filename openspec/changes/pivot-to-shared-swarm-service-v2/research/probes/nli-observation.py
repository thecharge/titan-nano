import hashlib
import json
import math
import time
from importlib.metadata import version
from pathlib import Path

import numpy as np
import onnxruntime as ort
import pyarrow.parquet as pq
from tokenizers import Tokenizer


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def verify(root, expected, flatten=False):
    manifest = json.loads((root / "acquisition.json").read_text())
    if manifest != expected:
        raise ValueError("Pinned evaluator manifest changed")
    for item in manifest["files"]:
        path = (root / (Path(item["path"]).name if flatten else item["path"])).resolve()
        if not path.is_relative_to(root.resolve()):
            raise ValueError("Evaluator artifact leaves its root")
        if sha(path) != item["sha256"] or path.stat().st_size != item["bytes"]:
            raise ValueError("Pinned evaluator artifact changed")
    return manifest


def wilson(successes, count):
    if count == 0:
        return [0.0, 1.0]
    z = 1.959963984540054
    proportion = successes / count
    scale = 1 + z * z / count
    center = (proportion + z * z / (2 * count)) / scale
    radius = z * math.sqrt(proportion * (1 - proportion) / count + z * z / (4 * count * count)) / scale
    return [max(0.0, center - radius), min(1.0, center + radius)]


def select(path, excluded):
    rows = pq.read_table(path).to_pylist()
    labels = ["entailment", "neutral", "contradiction"]
    selected = []
    for label in range(3):
        eligible = [row for row in rows if row["label"] == label and hashlib.sha256(row["premise"].encode()).hexdigest() not in excluded]
        eligible.sort(key=lambda row: hashlib.sha256((row["premise"] + "\0" + row["hypothesis"]).encode()).hexdigest())
        if len(eligible) < 200:
            raise ValueError("Calibration class is too small")
        for row in eligible[:200]:
            selected.append({**row, "label_name": labels[label], "pair_sha256": hashlib.sha256((row["premise"] + "\0" + row["hypothesis"]).encode()).hexdigest()})
    return selected


def probabilities(logits, temperature):
    if logits.ndim != 2 or logits.shape[1] != 3 or not np.isfinite(logits).all() or np.max(np.abs(logits)) > 1e6:
        raise ValueError("Invalid model logits")
    if not math.isfinite(temperature) or temperature <= 0:
        raise ValueError("Invalid calibration temperature")
    shifted = logits / temperature
    shifted -= shifted.max(axis=1, keepdims=True)
    values = np.exp(shifted)
    return values / values.sum(axis=1, keepdims=True)


def threshold_result(rows, scores, name, threshold):
    index = {"contradiction": 0, "entailment": 1, "neutral": 2}[name]
    accepted = [row for row, score in zip(rows, scores, strict=True) if score[index] >= threshold]
    true = sum(row["label_name"] == name for row in accepted)
    actual = sum(row["label_name"] == name for row in rows)
    precision = wilson(true, len(accepted))
    recall = wilson(true, actual)
    return {"threshold": threshold, "accepted": len(accepted), "true": true, "false": len(accepted) - true,
            "precision_95": precision, "recall_95": recall,
            "qualified": len(accepted) >= 100 and precision[0] >= 0.95 and recall[0] >= 0.5}


def run():
    model = Path("/model")
    data = Path("/dataset")
    pins = json.loads(Path(__file__).parent.parent.joinpath("nli-observation-inputs.json").read_text())
    if sha(Path(__file__)) != pins["runner_sha256"]:
        raise ValueError("Evaluator source changed")
    installed = {name: version(name) for name in pins["packages"]}
    if installed != pins["packages"]:
        raise ValueError("Evaluator package versions changed")
    model_manifest = verify(model, pins["model"])
    dataset_manifest = verify(data, pins["dataset"], flatten=True)
    development = select(data / "validation-00000-of-00001.parquet", set())
    premises = {hashlib.sha256(row["premise"].encode()).hexdigest() for row in development}
    heldout = select(data / "test-00000-of-00001.parquet", premises)
    ort.disable_telemetry_events()
    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.inter_op_num_threads = 1
    session = ort.InferenceSession(str(model / "onnx/model_quint8_avx2.onnx"), sess_options=options, providers=["CPUExecutionProvider"])
    labels = json.loads((model / "config.json").read_text())["id2label"]
    if labels != {"0": "contradiction", "1": "entailment", "2": "neutral"}:
        raise ValueError("Model labels changed")
    tokenizer = Tokenizer.from_file(str(model / "tokenizer.json"))
    tokenizer.enable_padding()
    logits = {}
    started = time.monotonic_ns()
    for split, rows in [("development", development), ("heldout", heldout)]:
        observed = []
        for offset in range(0, len(rows), 8):
            batch = rows[offset:offset + 8]
            tokens = tokenizer.encode_batch([(row["premise"], row["hypothesis"]) for row in batch])
            if max(len(token.ids) for token in tokens) > 512:
                raise ValueError("Input exceeds model token limit")
            inputs = {"input_ids": np.array([token.ids for token in tokens], dtype=np.int64),
                      "attention_mask": np.array([token.attention_mask for token in tokens], dtype=np.int64)}
            observed.extend(session.run(["logits"], inputs)[0].tolist())
        logits[split] = np.array(observed)
        print(json.dumps({"split": split, "pairs": len(rows)}), flush=True)
    mapping = {"contradiction": 0, "entailment": 1, "neutral": 2}
    gold = np.array([mapping[row["label_name"]] for row in development])
    temperatures = []
    for temperature in [0.5, 0.75, 1.0, 1.5, 2.0, 3.0]:
        scores = probabilities(logits["development"], temperature)
        loss = float(-np.log(np.clip(scores[np.arange(len(gold)), gold], 1e-12, 1)).mean())
        temperatures.append({"temperature": temperature, "negative_log_likelihood": loss})
    temperature = min(temperatures, key=lambda item: (item["negative_log_likelihood"], item["temperature"]))["temperature"]
    scores = {name: probabilities(values, temperature) for name, values in logits.items()}
    results = {}
    for name in ["contradiction", "entailment"]:
        candidates = [threshold_result(development, scores["development"], name, threshold) for threshold in [0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.95, 0.97, 0.99]]
        passed = [item for item in candidates if item["qualified"]]
        selected = max(passed, key=lambda item: (item["true"], -item["threshold"])) if passed else None
        evaluation = threshold_result(heldout, scores["heldout"], name, selected["threshold"]) if selected else None
        results[name] = {"development": candidates, "selected": selected, "heldout": evaluation}
    report = {"kind": "real-cpu-nli-benchmark-observation", "model": model_manifest, "dataset": dataset_manifest, "runner_sha256": pins["runner_sha256"],
              "software": installed, "policy": pins["policy"], "temperatures": temperatures,
              "temperature": temperature, "results": results, "elapsed_ms": (time.monotonic_ns() - started) / 1e6,
              "domain_admission": False, "limits": ["SNLI captions do not qualify Titan policy or evidence domains.",
                                                       "Original model authors evaluated SNLI; this is not a new independent model benchmark."],
              "pairs": {split: [{"pair_sha256": row["pair_sha256"], "label": row["label_name"], "probabilities": dict(zip(["contradiction", "entailment", "neutral"], values.tolist(), strict=True))}
                                 for row, values in zip(rows, scores[split], strict=True)] for split, rows in [("development", development), ("heldout", heldout)]}}
    Path("/output/nli-observation.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"domain_admission": False, "results": results, "elapsed_ms": report["elapsed_ms"]}), flush=True)


if __name__ == "__main__":
    run()
