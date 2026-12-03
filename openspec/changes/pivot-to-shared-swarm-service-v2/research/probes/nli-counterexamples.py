import copy
import importlib.util
import json
from pathlib import Path

import numpy as np


def run():
    source = Path(__file__).with_name("nli-observation.py")
    spec = importlib.util.spec_from_file_location("nli_observation", source)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    pins = json.loads(source.parent.parent.joinpath("nli-observation-inputs.json").read_text())
    cases = []

    def check(name, passed):
        cases.append({"case": name, "passed": bool(passed)})

    def refused(name, operation):
        try:
            operation()
            passed = False
        except ValueError:
            passed = True
        check(name, passed)

    check("unchanged-model-artifacts", module.verify(Path("/model"), pins["model"]) == pins["model"])
    check("unchanged-human-labeled-data", module.verify(Path("/dataset"), pins["dataset"], flatten=True) == pins["dataset"])
    changed = copy.deepcopy(pins["model"])
    changed["files"][0]["sha256"] = "0" * 64
    refused("changed-model-pin-refused", lambda: module.verify(Path("/model"), changed))
    data = copy.deepcopy(pins["dataset"])
    data["revision"] = "0" * 40
    refused("changed-dataset-revision-refused", lambda: module.verify(Path("/dataset"), data, flatten=True))
    check("large-perfect-sample-precision-bound", module.wilson(200, 200)[0] >= 0.95)
    check("large-high-precision-sample-bound", module.wilson(198, 200)[0] >= 0.95)
    check("small-perfect-sample-is-insufficient", module.wilson(5, 5)[0] < 0.95)
    check("uncertain-sample-is-insufficient", module.wilson(100, 200)[0] < 0.95)
    scores = module.probabilities(np.array([[0.0, 0.0, 0.0]]), 1.0)
    check("balanced-scores-are-normalized", np.allclose(scores, [[1 / 3, 1 / 3, 1 / 3]]))
    check("softmax-is-shift-invariant", np.allclose(module.probabilities(np.array([[1.0, 2.0, 3.0]]), 1.5), module.probabilities(np.array([[101.0, 102.0, 103.0]]), 1.5)))
    refused("nonfinite-model-score-refused", lambda: module.probabilities(np.array([[float("nan"), 0.0, 0.0]]), 1.0))
    refused("invalid-temperature-refused", lambda: module.probabilities(np.array([[0.0, 0.0, 0.0]]), -1.0))
    report = {"kind": "nli-artifact-and-confidence-counterexamples", "cases": cases,
              "passed": all(item["passed"] for item in cases), "runner_sha256": module.sha(source),
              "limits": ["These are integrity and mathematical checks, not new semantic model labels.", "Domain admission remains disabled."]}
    Path("/output/nli-counterexamples.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps({"passed": report["passed"], "cases": len(cases)}))
    raise SystemExit(0 if report["passed"] else 1)


if __name__ == "__main__":
    run()
