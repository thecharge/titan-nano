## ADDED Requirements

### Requirement: Task state reflects proof

A task SHALL be checked only when a passing scenario named in `acceptance-map.tsv` covers it.

#### Scenario: Task without passing scenario

- **WHEN** a task is checked and its mapped scenario fails or is absent
- **THEN** the specs gate fails

### Requirement: Gates are not loosened to pass

Timeouts, coverage thresholds and ignore patterns SHALL NOT change in the same change set as the code they affect.

#### Scenario: Ignore pattern added

- **WHEN** a coverage ignore pattern covers `testing/**` or `tooling/**`
- **THEN** the policy gate fails
