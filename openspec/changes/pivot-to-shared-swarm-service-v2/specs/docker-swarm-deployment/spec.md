## ADDED Requirements

### Requirement: PostgreSQL-only Docker installation

Every v2 mode SHALL run its service and PostgreSQL through Docker Compose without requiring host language runtimes or a native database installation. V2 dependency checks SHALL reject SQLite storage, cache, lock, and coordination implementations in the executable dependency graph.

#### Scenario: Clean local installation

- **WHEN** an owner with Docker and Compose starts the documented local stack on a declared host
- **THEN** the API and MCP become ready using containerized PostgreSQL without host Bun, Python, or PostgreSQL

#### Scenario: SQLite fallback introduced

- **WHEN** a v2 package adds a SQLite persistence import or dependency to its executable graph
- **THEN** dependency verification fails even if the package runs inside a container

### Requirement: One application across deployment modes

The service SHALL provide local owner, local team, hosted owner, and hosted team configurations using the same application images and operation schemas. Team modes SHALL require distinct identities; hosted modes SHALL require configured identity verification and encrypted ingress.

#### Scenario: Team cooperation

- **WHEN** two authenticated members use a local or hosted team installation
- **THEN** they can share authorized workflow revisions while an uninvited identity cannot access their workspace

#### Scenario: Mode change

- **WHEN** an owner changes an installation from owner mode to team mode
- **THEN** existing workspace data remains private until membership and sharing grants are explicitly assigned

### Requirement: Durable startup and recovery

Compose SHALL manage migrations, readiness, internal database networking, named data volumes, and non-destructive shutdown. The application SHALL recover from dependency restarts beyond initial startup ordering.

#### Scenario: Database restart

- **WHEN** PostgreSQL restarts after acknowledging a queued task
- **THEN** application readiness reflects the outage and recovery preserves the task and its message history

#### Scenario: Failed migration

- **WHEN** a required migration fails
- **THEN** application readiness fails without switching to SQLite or resetting data volumes

### Requirement: Actual cross-platform acceptance

Release claims SHALL require retained acceptance results from actual declared macOS, Windows, and Linux hosts using Docker Engine or Docker Desktop. Alternative engines SHALL not substitute for those required results. Acceptance SHALL cover both declared container architectures and host-specific mounts, paths, permissions, networking, MCP connections, restart, backup, restore, and upgrade.

#### Scenario: Windows acceptance

- **WHEN** the acceptance suite runs on the declared Windows host using Docker Desktop and its WSL 2 backend
- **THEN** the report records actual path, repository-write, client-pipe, and recovery results with host and image identities

#### Scenario: Missing Mac evidence

- **WHEN** Linux containers build successfully but no declared Mac host has completed acceptance
- **THEN** Mac readiness remains pending and the release report does not infer a pass from the image build

### Requirement: Bounded container authority

Default service, executor, bridge, and verification containers SHALL run without privileged mode or host Docker socket access. Repository mounts and secret references SHALL be limited to the assigned executor's authority.

#### Scenario: Scoped repository mount

- **WHEN** an executor runs a task assigned to one repository
- **THEN** it cannot read another host repository or provider secrets absent from its declared mounts and grants

#### Scenario: Protocol logs

- **WHEN** a standard-input MCP client connects through the containerized bridge
- **THEN** protocol output contains only protocol messages and diagnostic logs use a separate stream

### Requirement: Reproducible verification bundle

The stack SHALL provide a documented containerized verification entry point that emits machine-readable results and a readable summary. Reports SHALL identify host, source, image digests, database, proof tools, commands, exit results, and pending checks.

#### Scenario: Full prepared verification

- **WHEN** a developer runs verification with the pinned images and prepared dependencies
- **THEN** formal checks, real PostgreSQL contracts, scripted MCP tests, and fake-harness campaigns produce retained reports without paid inference

#### Scenario: Incomplete host or proof check

- **WHEN** a required host run is unavailable or a proof tool cannot complete
- **THEN** the summary identifies the missing result and does not report complete release readiness
