## ADDED Requirements

### Requirement: Persistent scoped channels

The MCP SHALL manage channels, membership, threads, messages, recipients, attachments, acknowledgements, and replay for teams, problems, and campaigns. Message acknowledgement SHALL NOT imply work acceptance.

#### Scenario: Resume a problem channel

- **WHEN** a permitted person reconnects after messages arrived during disconnection
- **THEN** the channel replays retained messages and attachment references in declared order

#### Scenario: Foreign channel attachment

- **WHEN** a harness requests an attachment from a channel outside its grant
- **THEN** the service reveals neither protected content nor existence details

### Requirement: Versioned problem blackboard

Each problem SHALL have a shared blackboard containing specification, context, hypotheses, questions, decisions, tasks, candidates, evidence, challenges, and disputes. Updates SHALL retain contributors, expected revisions, and source links.

#### Scenario: Shared problem evidence

- **WHEN** a person and harness add evidence and a challenge to one problem
- **THEN** both contributions appear with attribution and links to the affected candidate and requirement

#### Scenario: Concurrent blackboard edits

- **WHEN** two participants update the same blackboard revision
- **THEN** the service returns a conflict rather than silently overwriting one contribution

### Requirement: Human and harness participation

People and harnesses SHALL share scoped team participation through MCP and dashboard operations for discussion, assignment, evidence, review, approval, pause, and dispute resolution. Identity and authority SHALL remain attributable for every contribution.

#### Scenario: Human challenges harness work

- **WHEN** a person disputes a harness candidate and requests revision
- **THEN** the same problem retains the dispute, changed assignment, and later independent acceptance evidence

#### Scenario: Persona impersonates reviewer

- **WHEN** an executor renames its persona to appear as a separate reviewer
- **THEN** Titan retains its actual identity and does not count the rename as independent review

### Requirement: Local and distributed team execution

The service SHALL coordinate local and remote harnesses using registered capabilities, capacity, repository scope, grants, leases, and retained task state. Reassignment SHALL fence old attempts and reconcile uncertain effects.

#### Scenario: Mixed team completes work

- **WHEN** a local harness and remote harness claim different permitted tasks for the same problem
- **THEN** the common blackboard and channel show their progress and evidence under one workspace authority

#### Scenario: Disconnected harness returns

- **WHEN** a disconnected harness returns after another executor receives its assignment
- **THEN** its stale attempt cannot overwrite the current result or spend a released reservation

### Requirement: Shared alignment and evaluator calibration

Titan SHALL retain alignment sessions binding scope, specification, roles, budgets, authority, acceptance rules, and stop conditions before dispatch. Evaluators SHALL meet held-out calibration rules before their scores authorize acceptance.

#### Scenario: Aligned multiplayer dispatch

- **WHEN** people and harnesses approve the current problem agreement and required evaluators pass calibration
- **THEN** Titan dispatches pinned assignments and retains the agreement and evaluator evidence

#### Scenario: Scope changes during collaboration

- **WHEN** a participant changes agreed scope or required evaluation policy
- **THEN** affected approvals and checks become stale and cannot authorize further acceptance
