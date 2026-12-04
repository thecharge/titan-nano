## ADDED Requirements

### Requirement: Automatic rolling release discovery

Titan SHALL check its configured release source on a configurable schedule and offer a dashboard check-now action. The dashboard SHALL show installed and available revisions, compatibility, release notes, check time, and failed or stale check status.

#### Scenario: New rolling release available

- **WHEN** a scheduled check finds a newer permitted release
- **THEN** Titan records and displays its verified metadata without upgrading unless policy authorizes it

#### Scenario: Update source unavailable

- **WHEN** the release source cannot be reached
- **THEN** Titan retains the installed revision and reports the failed check without interpreting missing data as up to date

### Requirement: Opt in self upgrade and manual dashboard upgrade

Titan SHALL provide dashboard and MCP upgrade controls and an opt-in automatic upgrade policy with scope, channel, schedule, and approval rules. Enabling or disabling that policy SHALL be attributable and versioned.

#### Scenario: Enabled automatic upgrade

- **WHEN** a permitted update passes policy during its allowed window with automatic upgrades enabled
- **THEN** Titan starts the same recorded upgrade operation used by the dashboard and streams its progress

#### Scenario: Automatic upgrade disabled

- **WHEN** a new update is discovered while automatic upgrade is disabled
- **THEN** Titan reports availability and waits for an authorized manual action without changing the running release

### Requirement: Verified release admission

Upgrade admission SHALL verify release identity, trusted metadata, artifact digests, signatures, architecture, schema compatibility, required evidence, and available recovery resources. Mutable latest tags alone SHALL NOT authorize installation.

#### Scenario: Admit a compatible update

- **WHEN** an operator selects a trusted release matching the installation and required evidence
- **THEN** Titan pins its exact artifacts and creates an auditable upgrade plan

#### Scenario: Tampered update artifact

- **WHEN** a downloaded artifact fails signature, digest, or compatibility verification
- **THEN** Titan rejects the upgrade without running that artifact or replacing the installed release

### Requirement: Updates for every managed package and database

Titan SHALL provide update discovery, manual updates, and opt-in automatic updates for every managed package. This includes Titan packages, SDKs, skills, workflows, personas, plugins, third-party dependencies, and PostgreSQL. Updates SHALL retain compatibility checks, trusted artifact checks, audit history, and recovery evidence. Database updates SHALL verify backups and preserve data without requiring another database instance or additional container.

#### Scenario: Third-party or database update

- **WHEN** an authorized owner selects an available dependency or PostgreSQL update
- **THEN** Titan shows its compatibility, affected capabilities, downtime, backup checks, and recovery plan before applying the approved update

#### Scenario: Unsafe database upgrade

- **WHEN** an update lacks a checked recovery path or requires another database container
- **THEN** Titan refuses application and reports the unmet requirement without changing the installed database

### Requirement: Recoverable upgrade under active work

Upgrades SHALL coordinate exclusive ownership, drain new dispatches, reconcile active work, verify backups and migrations, check readiness, and preserve replay and client compatibility. Failure SHALL use a verified rollback or explicit recovery state without blind database downgrade.

#### Scenario: Upgrade with active harnesses

- **WHEN** an authorized upgrade begins while local and remote harnesses have active assignments
- **THEN** Titan applies its declared drain policy, preserves acknowledged work, and resumes compatible assignments after health verification

#### Scenario: Crash during schema migration

- **WHEN** Titan stops during a migration
- **THEN** recovery resumes from the durable operation journal and cannot claim success or run competing migrations

### Requirement: Built-in upgrade execution and visible history

Titan SHALL execute approved upgrade plans without a separate controller service or unrestricted Docker access. The dashboard SHALL retain upgrade progress, logs, telemetry, prior versions, rollback actions, and outcomes.

#### Scenario: Dashboard upgrade through Titan

- **WHEN** an authorized user starts a manual upgrade from the dashboard
- **THEN** Titan applies only the approved release plan and the dashboard recovers its operation after service restart

#### Scenario: Arbitrary updater command

- **WHEN** a client supplies a shell command or unapproved image instead of a registered upgrade plan
- **THEN** Titan refuses it and the product service does not gain host execution authority
