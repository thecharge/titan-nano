## ADDED Requirements

### Requirement: Harness execution beside the repository

The service SHALL dispatch only to registered executors with current repository and tool grants and pinned catalog inputs.

#### Scenario: Local harness assignment

- **WHEN** an authorized connected coding harness claims a task
- **THEN** it receives the pinned brief, persona, skills, backend configuration, and budget reservation for its repository

#### Scenario: Disconnected conversation

- **WHEN** no executor is connected after a user closes their conversation
- **THEN** queued work remains inspectable and the service does not report that an agent is running

### Requirement: Retained code evidence

The executor SHALL retain repository revision, candidate digest, command, exit result, environment, and producing identity for build and challenge evidence. It SHALL invalidate evidence when its recorded code dependencies change.

#### Scenario: Candidate changes after review

- **WHEN** a reviewed file dependency changes before the campaign decision
- **THEN** the earlier check cannot authorize the new candidate and the executor requests fresh verification

#### Scenario: Shared live execution

- **WHEN** the owner selects cooperative work on one live tree
- **THEN** existing file claims, observations, and candidate commitments still constrain promotion

### Requirement: Local and hosted storage parity

The service SHALL use PostgreSQL in Docker for local and hosted deployment under the same behavioral storage contracts. It SHALL exclude SQLite from v2 runtime storage, caches, locks, and coordination. Hosted release SHALL additionally prove workspace isolation, real concurrent claims, artifact recovery, and backup restoration.

#### Scenario: Backend contract replay

- **WHEN** the same conflict, duplicate delivery, and restart cases run against real PostgreSQL in local and hosted configurations
- **THEN** both configurations produce the same externally observable operation results

#### Scenario: Hosted release missing evidence

- **WHEN** PostgreSQL recovery or tenant-isolation checks have not passed
- **THEN** local release may remain available but hosted readiness is reported as blocked

### Requirement: Reversible legacy import

The service SHALL preview and copy legacy knowledge, personas, skills, and historical run references without rewriting v1 journals. It SHALL preserve import provenance and refrain from assigning new verification claims to historical content.

#### Scenario: Repeated import

- **WHEN** an owner repeats an interrupted import with its original identifier
- **THEN** the importer resumes without duplicating revisions and the original v1 files remain unchanged

#### Scenario: Incompatible writer

- **WHEN** an older runtime opens storage with a newer incompatible format
- **THEN** it refuses before writing and reports the required compatible runtime

### Requirement: Complete local acceptance path

The implementation SHALL provide a reproducible local path covering catalog creation, task messaging, executor work, challenge, decision, and evidence inspection. It SHALL include packaged CLI and SDK clients, MCP, dashboard interaction, and generated documentation through real container ingress. Automated acceptance SHALL use fake harnesses and scripted protocol clients without paid model inference or GitHub Actions.

#### Scenario: Offline campaign acceptance

- **WHEN** a developer runs the documented local acceptance command with stubbed model responses
- **THEN** it completes the campaign path and proves recovery after an injected executor restart

#### Scenario: Live inference required

- **WHEN** a configured calibration run needs a real external model
- **THEN** it remains a separately authorized activity and is not reported as covered by offline fixture tests

### Requirement: Visible task and turn ownership

Every workflow run SHALL retain task and turn assignments with the real person, harness, agent session, and assigned persona kept distinct. Each assignment SHALL state its inputs, permitted actions, excluded actions, deadline, and result checks. Live views SHALL show queued, claimed, running, waiting, retrying, failed, cancelled, and completed states. Missing heartbeats SHALL show stale or unknown state. Assignment changes and results SHALL use current ownership and current grants.

#### Scenario: Inspect multiplayer assignments

- **WHEN** people and harnesses share a run with different task and knowledge grants
- **THEN** each permitted viewer can inspect who owns each task and turn, what they may do, and its current authorized history

#### Scenario: Reject an expired owner result

- **WHEN** a disconnected agent submits a result after its task was reassigned or its access was removed
- **THEN** Titan rejects the obsolete result and records the reason without exposing the new assignee private inputs

### Requirement: Versioned OpenCode adaptation

Titan SHALL provide checked OpenCode configuration, installation, discovery, hook reminders, opt-out, and a work adapter for each declared OpenCode version. The work adapter SHALL use native Titan assignments, personas, skills, task history, challenges, and knowledge operations. It SHALL retain participant identity and recover interrupted work without duplicate submissions. A setup or discovery check alone SHALL not establish working task execution.

#### Scenario: Inspect and install a checked OpenCode connection

- **WHEN** a user selects a declared OpenCode version and local or hosted Titan origin
- **THEN** Titan generates that version configuration and preserves native authentication for hosted access

#### Scenario: Complete assigned work through OpenCode

- **WHEN** a registered OpenCode harness receives an authorized task with pinned personas and skills
- **THEN** it reports work, challenge results, and knowledge changes through Titan with its own identity

#### Scenario: Refuse an unchecked OpenCode version

- **WHEN** a client version has no passing adapter contract checks
- **THEN** Titan reports the missing compatibility check instead of claiming acceptance

#### Scenario: Recover an interrupted OpenCode assignment

- **WHEN** an OpenCode session disconnects after submitting work but before receiving its reply
- **THEN** the adapter reads the retained assignment and retries without another submission
