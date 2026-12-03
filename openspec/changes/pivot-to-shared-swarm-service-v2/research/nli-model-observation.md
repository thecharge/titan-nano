# CPU language model observation

Empirical KB admission remains disabled. The model failed the declared entailment gate. Its contradiction result alone cannot admit a claim or a mutation report.

Reader: a developer reviewing ingestion evidence. Purpose: identify the tested model, repeat the prepared experiment, and understand its limits.

## Inputs and result

Natural language inference, or NLI, compares a source with a claim. The model assigns scores for entailment, contradiction, and neutral evidence. Entailment means that the source implies the claim. Neutral evidence establishes neither entailment nor contradiction.

The [input record](nli-observation-inputs.json) pins the model, tokenizer, dataset, software, and decision rules. The [observed output](nli-observation-local.json) retains scores and source hashes for each pair. It includes no source sentences.

The model is [cross-encoder/nli-deberta-v3-small](https://huggingface.co/cross-encoder/nli-deberta-v3-small). Its pinned revision is `fa2804872c3b4bd748f38c0185cc85775361e735`. The experiment uses its published ONNX artifact for AVX2 processors. The model card states an Apache-2.0 license.

The [Stanford Natural Language Inference corpus](https://huggingface.co/datasets/stanfordnlp/snli), or SNLI, provides human-written pairs with human labels. Its pinned revision is `cdb5c3d5eed6ead6e5a341c8e56e669bb666725b`. The publisher states a CC-BY-SA-4.0 license. Dataset text remains in local evaluation files. The experiment does not generate semantic labels with an LLM.

Each split contains 200 examples for each of the three labels. The calibration split selects a temperature and thresholds before held-out evaluation. A temperature rescales model scores before conversion to probabilities. The held-out sample excludes source sentences selected for calibration. Dataset and model label orders differ. The code maps their label names explicitly. Inputs longer than 512 tokens fail. The runner does not remove trailing text.

| Check                            | Observed result                                                  |
| -------------------------------- | ---------------------------------------------------------------- |
| Calibration pairs                | 600                                                              |
| Held-out pairs                   | 600                                                              |
| Selected temperature             | 1.5                                                              |
| Selected contradiction threshold | 0.95                                                             |
| Held-out contradiction decisions | 164 correct and two incorrect decisions among 166 accepted pairs |
| Contradiction precision interval | 0.9571 to 0.9967 at the declared 95 percent level                |
| Entailment threshold             | None passed the calibration gate                                 |
| Empirical domain admission       | Disabled                                                         |

The gate requires at least 100 accepted pairs. It also requires precision and recall lower bounds of 0.95 and 0.5. Precision measures the fraction of accepted decisions that have the expected label. Recall measures the fraction of examples with that label that the model accepts. The runner uses Wilson confidence intervals to express sample uncertainty.

The [counterexample report](nli-counterexamples-local.json) records 12 passing checks. Unchanged model and dataset inputs pass. Changed pins fail. Large samples with high precision pass the mathematical bound. Small perfect samples and uncertain samples fail it. Invalid temperatures and scores that are not finite fail before score conversion. These are integrity and mathematical checks, not new semantic labels.

## Runtime and limits

The run used the pinned Python container with networking disabled and a read-only root. Its limits were two CPU cores and 2048 MiB of memory. ONNX Runtime used two computation threads and one scheduling thread. The software record pins all 21 installed packages and their wheel hashes. The [requirements file](probes/nli-requirements.txt) binds installation to those hashes.

The recorded inference section took 18494.882657 ms in one run. That section excludes process creation and model loading. It is not complete pipeline performance. Peak memory, full request cost, and comparison under concurrent work remain unmeasured.

SNLI captions do not qualify Titan policy or evidence domains. Balanced label sampling also differs from deployment label frequencies. Its measured precision cannot establish deployment precision under different frequencies. The model authors already used SNLI. This is not a new independent model benchmark.

The model cannot supply source authority, rights, independent origins, or current review receipts. The experiment does not connect its scores to automatic PostgreSQL admission. Domain labels, evaluator changes, confidence gates, and complete ingestion acceptance remain required.

## Repeat with prepared artifacts

Run from the delivery checkout after preparing the pinned assets and package target. The input record names every required file and digest. The local model directory contains its acquisition record and published model files. The local dataset directory contains its acquisition record, publisher card, and two evaluation files. The prepared package target is `.titan-delivery/comparison-nli`. Use a dedicated writable output directory. Keep model, dataset, software, and research mounts read-only.

```bash
docker run --rm --read-only --network none \
  --cpus 2 --memory 2048m --pids-limit 128 \
  --cap-drop ALL --security-opt no-new-privileges \
  -e TOKENIZERS_PARALLELISM=false \
  -v "$PWD/.titan-delivery/comparison-nli:/usr/local/lib/python3.12/site-packages:ro" \
  -v "$PWD/.titan-delivery/nli-model:/model:ro" \
  -v "$PWD/.titan-delivery/snli:/dataset:ro" \
  -v "$PWD/openspec/changes/pivot-to-shared-swarm-service-v2/research:/research:ro" \
  -v "$PWD/.titan-delivery/nli-runs/checked:/output:rw" \
  docker.io/library/python@sha256:4a68d3169325c47e1bafbb86425220f03fbdff6f079a419e8d39407183288217 \
  python -s /research/probes/nli-observation.py
```

Run the same container with `/research/probes/nli-counterexamples.py` to check the integrity and confidence cases. The output reports remain research evidence. They do not select a backend or qualify product delivery.
