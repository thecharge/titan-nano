## ADDED Requirements

### Requirement: Separate evaluation data

The service SHALL version evaluation labels and provenance and keep held-out cases separate from tuning and campaign examples. Held-out cases are examples reserved for measuring behavior after tuning.

#### Scenario: Evaluation provenance

- **WHEN** an evaluator runs against a held-out dataset
- **THEN** its report pins case versions, labels, domain, evaluator configuration, and calibration method

#### Scenario: Data contamination

- **WHEN** a held-out case was exposed during tuning or campaign preparation
- **THEN** the report marks it contaminated and excludes it from independent release evidence

### Requirement: Measured release policy

The service SHALL compare evaluation results with a predeclared domain policy for false acceptance, false rejection, abstention, and coverage. Reports SHALL include sample counts and uncertainty estimates.

#### Scenario: Passing evaluation

- **WHEN** held-out measurements meet every configured error and coverage bound
- **THEN** the service can activate the gate only for the evaluated domain and pinned evaluator version

#### Scenario: Unmeasured threshold

- **WHEN** a caller supplies a probability threshold without a passing evaluation report
- **THEN** results remain advisory and cannot authorize automatic knowledge acceptance

### Requirement: Calibration invalidation

The service SHALL invalidate dependent gates when model, prompt, parser, mutation operators, or calibration versions change.

#### Scenario: Changed evaluator

- **WHEN** the active language model changes
- **THEN** the previous report remains inspectable and automatic decisions wait for evaluation of the new version

#### Scenario: Unsupported domain

- **WHEN** a gate evaluated on key-rotation policy receives an unrelated medical claim
- **THEN** the service records domain mismatch and refuses automatic acceptance

### Requirement: Inspectable disagreement

The service SHALL preserve human and model disagreements with label provenance and an authorized adjudication record.

#### Scenario: Corrected reference label

- **WHEN** an adjudicator changes a disputed label
- **THEN** a new dataset revision records the reason and dependent reports require reassessment

#### Scenario: Silent label replacement

- **WHEN** a caller tries to replace labels inside an existing evaluation report
- **THEN** the service refuses the immutable update

### Requirement: Recalibration before renewed automatic acceptance

Titan SHALL permit requested or drift-triggered recalibration with versioned datasets, policy, evaluator, and participant agreement. A failed, incomplete, or contaminated recalibration SHALL keep affected automatic gates disabled or advisory.

#### Scenario: Drift triggers recalibration

- **WHEN** observed errors exceed the predeclared monitoring bound for an active evaluation domain
- **THEN** Titan marks the gate stale, creates a recalibration operation, and exposes affected work in the dashboard

#### Scenario: Recalibration uses exposed cases

- **WHEN** an evaluator is tuned using cases later presented as held-out recalibration evidence
- **THEN** Titan rejects that evidence and cannot restore automatic acceptance from the contaminated report
