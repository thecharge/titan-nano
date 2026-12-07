## ADDED Requirements

### Requirement: Titan delivers its own change through its MCP

Every task of this change SHALL run as a Titan run with a builder step and an independent falsifier step. The run record SHALL hold the evidence. A task SHALL be checked only after its falsifier step passed.

#### Scenario: Task delivered through Titan

- **WHEN** a task is completed
- **THEN** a Titan run holds the build evidence and a passed falsification round by a different actor

#### Scenario: Task without a Titan run

- **WHEN** a task is checked and no Titan run with a passed falsification round names it
- **THEN** the specs gate fails

### Requirement: Falsification rounds are reproducible and bound to the candidate

A falsification round SHALL name the candidate digest, the falsifier identity and the attacks tried. A new digest SHALL invalidate earlier rounds. An unresolved finding SHALL block acceptance.

#### Scenario: Candidate changes after falsification

- **WHEN** the candidate digest changes after a passed round
- **THEN** the earlier round no longer counts and a new round is required

#### Scenario: Builder falsifies own work

- **WHEN** the falsifier identity equals the builder identity
- **THEN** Titan refuses the falsifier step

### Requirement: Run handling survives restarts and upgrades

Runs SHALL keep claims, leases, retries and step results in the database. A restart or an upgrade SHALL NOT lose an acknowledged step result or run a step twice.

#### Scenario: Restart during a claimed step

- **WHEN** Titan restarts while a step is claimed
- **THEN** the lease expires or resumes and the step result is recorded once

### Requirement: Migrations support two revisions at once

Each migration SHALL be journaled, resumable and compatible with the previous and the next revision. A destructive change SHALL ship only in a later revision after no running revision uses the old shape.

#### Scenario: Crash during migration

- **WHEN** Titan stops during a migration
- **THEN** recovery resumes from the journal and no competing migration runs

#### Scenario: Old revision after migration

- **WHEN** the previous revision still serves requests after a migration step
- **THEN** its requests succeed against the migrated schema

### Requirement: Self update with zero downtime

Titan SHALL install a new verified revision beside the running one, check its health, shift traffic and drain the old revision. During this, no request SHALL fail, no acknowledged work SHALL be lost and MCP clients SHALL keep or resume their sessions.

#### Scenario: Update under load

- **WHEN** an update runs while a probe sends requests without pause
- **THEN** the probe sees zero failed requests and the revision reported by Titan changes

#### Scenario: New revision fails its health check

- **WHEN** the new revision is not healthy
- **THEN** traffic stays on the old revision and the failure is recorded

#### Scenario: Crash between update phases

- **WHEN** Titan stops between two update phases
- **THEN** recovery resumes from the journal and the service stays available

#### Scenario: Arbitrary updater command

- **WHEN** a client supplies a shell command or an unapproved artifact
- **THEN** Titan refuses it
