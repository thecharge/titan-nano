## ADDED Requirements

### Requirement: Frozen campaign agreement

The service SHALL pin each campaign's goal, repository, constraints, acceptance rules, authority, budget, roles, and stop conditions before dispatch.

#### Scenario: Aligned dispatch

- **WHEN** an authorized owner activates a complete campaign brief
- **THEN** every assignment references its immutable brief revision and acceptance rules

#### Scenario: Changed agreement

- **WHEN** an owner changes acceptance rules after work begins
- **THEN** the service creates another brief revision and requires renewed approval before new dispatch against it

### Requirement: Bounded campaign execution

The service SHALL reserve shared budget before dispatch and enforce dependencies, deadlines, retry limits, and pause decisions.

#### Scenario: Competing budget reservations

- **WHEN** two assignments concurrently request the same remaining budget
- **THEN** committed reservations never exceed the campaign limit

#### Scenario: Pause and resume

- **WHEN** an owner pauses a campaign with running assignments and later resumes it
- **THEN** new dispatch stops during the pause and resume reconciles running or uncertain attempts first

### Requirement: Independent challenge evidence

The service SHALL require a separate challenge before accepting a candidate and record reviewer independence and conflicts.

#### Scenario: Reproducible refutation

- **WHEN** a challenger finds a failing check against the retained candidate
- **THEN** the campaign preserves the command, candidate digest, result, and producing identity and blocks acceptance

#### Scenario: Renamed reviewer

- **WHEN** the worker submits its own assessment under another persona name
- **THEN** the service records the shared execution identity and refuses to count it as an independent challenge

### Requirement: Evidence-based campaign decision

The service SHALL decide against pinned acceptance checks and preserve unresolved disagreements, remaining limits, and publication authority.

#### Scenario: Accepted candidate

- **WHEN** current build and challenge evidence satisfy the campaign's acceptance rules
- **THEN** an authorized decision records the accepted candidate digest and evidence before any separately authorized publication

#### Scenario: Majority without evidence

- **WHEN** most reviewers approve but a required check is missing or contradicts approval
- **THEN** the service blocks acceptance and records the unresolved evidence
