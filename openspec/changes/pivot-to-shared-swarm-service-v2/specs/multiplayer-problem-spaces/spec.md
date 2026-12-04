## ADDED Requirements

### Requirement: Saved channels with access rules

The MCP SHALL keep shared channels for teams, problems, and campaigns. Each channel MUST keep its members, threads, messages, recipients, attachments, and read receipts. A read receipt MUST NOT mean that the work passed review.

#### Scenario: Resume a problem channel

- **WHEN** a permitted person reconnects after messages arrived during disconnection
- **THEN** the channel shows saved messages and attachment links in their saved order

#### Scenario: Foreign channel attachment

- **WHEN** a harness requests an attachment from a channel it cannot read
- **THEN** Titan hides the attachment and does not reveal whether it exists

### Requirement: Shared problem board with saved versions

Each problem SHALL have a shared board. It MUST contain the specification, background, possible explanations, questions, decisions, tasks, proposed results, saved checks, challenges, and disputes. Each update MUST keep its author, expected version, and source links.

#### Scenario: Shared problem checks

- **WHEN** a person and harness add test results and a challenge to one problem
- **THEN** both contributions show their authors and links to the proposed result and requirement

#### Scenario: Concurrent board edits

- **WHEN** two participants update the same board version
- **THEN** Titan reports a conflict and keeps the first saved change

### Requirement: Human and harness participation

People and harnesses SHALL work together through the MCP and dashboard within their permissions. They MUST be able to discuss, assign, submit checks, review, approve, pause, and settle disputes. Each contribution MUST show its author and that author's permission to act.

#### Scenario: Human challenges harness work

- **WHEN** a person disputes a proposed result and requests a change
- **THEN** the same problem keeps the dispute, changed assignment, and later checks by a separate reviewer

#### Scenario: Persona impersonates reviewer

- **WHEN** an executor renames its persona to appear as a separate reviewer
- **THEN** Titan retains its actual identity and does not count the rename as independent review

### Requirement: Local and remote teams do the work

Titan SHALL assign work to local and remote harnesses using their saved capabilities, capacity, repository access, and permissions. Each assignment MUST have a time limit and saved progress. A new assignment MUST prevent an old attempt from changing the current result. Titan MUST check uncertain earlier changes before retrying them.

#### Scenario: Mixed team completes work

- **WHEN** a local harness and remote harness claim different permitted tasks for the same problem
- **THEN** the shared board and channel show their progress and saved checks under one workspace owner

#### Scenario: Disconnected harness returns

- **WHEN** a disconnected harness returns after another executor receives its assignment
- **THEN** its stale attempt cannot overwrite the current result or spend a released reservation

### Requirement: Agree on the plan and test reviewer judgment

Titan SHALL save the team's agreement before assigning work. The agreement MUST include scope, specification, roles, budgets, permissions, acceptance rules, and stop conditions. Reviewers MUST pass separate tests of their judgment before their scores can approve work. Those tests MUST use cases excluded from their training examples.

#### Scenario: Assign work after the team agrees

- **WHEN** people and harnesses approve the current agreement and required reviewers pass their judgment tests
- **THEN** Titan assigns exact saved versions and keeps the agreement and reviewer test results

#### Scenario: Scope changes during collaboration

- **WHEN** a participant changes the agreed scope or required review rules
- **THEN** affected approvals and checks become out of date and cannot approve more work

### Requirement: Three people complete one real job

Titan SHALL pass one complete job with three people using Codex, Claude Code, and Antigravity through the same MCP server. Each person MUST have a separate checked identity and client profile. Their harnesses MUST use the same project, shared channel, problem board, and current agreement. The test MUST change and test a real code fixture. Model replies MUST use the declared local fixtures without external inference.

#### Scenario: Plan build challenge and deliver together

- **WHEN** Alice uses Codex, Ben uses Claude Code, and Cara uses Antigravity to repair a CSV importer
- **THEN** Alice creates the skills, personas, workflow, goal, acceptance checks, and task split through MCP
- **AND** all three agree to the same saved plan before Titan assigns work
- **AND** Ben claims the build task and submits a changed code version with its test results
- **AND** Cara finds a duplicate-row case that fails and Titan keeps the job open
- **AND** Ben fixes the code and Cara checks the new version without accepting the old test results
- **AND** Titan accepts the job only after the required checks pass and Alice approves the current result
- **AND** all three can read the decisions, messages, assignments, changed files, and final result in the dashboard

#### Scenario: Change the goal during shared work

- **WHEN** Alice adds a required malformed-row check while Ben has an active assignment
- **THEN** Titan marks the earlier agreement and affected approvals out of date
- **AND** each participant acknowledges the new plan before affected work can be accepted
- **AND** the dashboard shows who still needs to agree and why acceptance is blocked

#### Scenario: Reconnect and reject an old result

- **WHEN** Cara disconnects and Ben's assignment expires before another permitted attempt starts
- **THEN** Cara reads missed messages in order after reconnecting
- **AND** Ben's old attempt cannot replace the current work or approve its result
- **AND** a repeated message or task submission does not create a second contribution

#### Scenario: Build shared knowledge without sharing private notes

- **WHEN** the three people save the importer lesson with links to the source version and passing tests
- **THEN** the project note links to the completed job and its checks
- **AND** a private note remains visible only to its permitted reader
- **AND** changed source text makes affected checks out of date until they run again
- **AND** copied notes do not count as separate sources that confirm the same statement

#### Scenario: Reject a catalog-only multiplayer result

- **WHEN** a test only creates catalog items or opens three connections as the same user
- **THEN** it cannot pass the three-person job or generate its completed tutorial
- **AND** a changed persona name cannot count as a separate reviewer

### Requirement: Recorded end-to-end harness tutorials

Acceptance SHALL run three installed harness clients owned by two people through actual Titan operations. The tutorials SHALL cover one shared Titan, three federated Titans, and three federated Titans joined to a hosted coordinator. Each tutorial SHALL agree on a backlog, assign tasks, exchange messages, run independent challenges, and build permitted knowledge. Passing runs SHALL generate instructions and scrubbed behavior snapshots. Repeat tests SHALL reuse recorded model responses without new token calls. Changed contracts SHALL invalidate affected recordings.

#### Scenario: Complete the three cooperation layouts

- **WHEN** the installed clients run each required layout with isolated identities and test data
- **THEN** generated tutorials show real messages, backlog decisions, assignments, challenge rounds, knowledge writes, and each server's retained history

#### Scenario: Stale recording or private information

- **WHEN** a recorded trace uses an old operation contract or contains private knowledge, tokens, or host paths
- **THEN** the repeat test or document gate rejects it and does not publish the trace
