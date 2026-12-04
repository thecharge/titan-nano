## ADDED Requirements

### Requirement: PostgreSQL-only Docker installation

Every v2 mode SHALL run its service and PostgreSQL in its two containers without requiring host language runtimes or a native database installation. V2 dependency checks SHALL reject SQLite storage, cache, lock, and coordination implementations in the executable dependency graph.

Local build and verification commands SHALL accept Docker and Podman through a shared command path. A Docker CLI connected to Podman SHALL be accepted. Reports SHALL record the actual engine. Local source builds SHALL proceed without a running container engine.

#### Scenario: Clean local installation

- **WHEN** an owner with Docker starts the documented local stack on a declared host
- **THEN** the API and MCP become ready using containerized PostgreSQL without host Bun, Python, or PostgreSQL

#### Scenario: SQLite fallback introduced

- **WHEN** a v2 package adds a SQLite persistence import or dependency to its executable graph
- **THEN** dependency verification fails even if the package runs inside a container

#### Scenario: Docker CLI connected to Podman

- **WHEN** a developer runs the shared container commands through a Docker CLI connected to Podman
- **THEN** the commands use that endpoint and record Podman results without claiming a Docker Engine pass

#### Scenario: Local build without an engine

- **WHEN** a developer builds the server with the pinned local runtime while the container engine is unavailable
- **THEN** the server build and local command tests run without starting a container

### Requirement: One application across deployment modes

The service SHALL provide local owner, local team, hosted owner, and hosted team configurations using the same application images and operation schemas. Team modes SHALL require distinct identities; hosted modes SHALL require configured identity verification and encrypted ingress.

#### Scenario: Team cooperation

- **WHEN** two authenticated members use a local or hosted team installation
- **THEN** they can share authorized workflow revisions while an uninvited identity cannot access their workspace

#### Scenario: Mode change

- **WHEN** an owner changes an installation from owner mode to team mode
- **THEN** existing workspace data remains private until membership and sharing grants are explicitly assigned

### Requirement: Durable startup and recovery

Titan SHALL provide user-managed commands for migrations, readiness, internal database networking, explicit local state folders, and non-destructive shutdown. The application SHALL recover from dependency restarts beyond initial startup ordering.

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

Only the Titan server and PostgreSQL containers SHALL run. Both SHALL run without privileged mode or unrestricted host Docker socket access. Titan SHALL restrict repository access and secret references to current grants.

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

### Requirement: Explicit persistent local spaces

Every installation SHALL retain a configured user home and registered project spaces outside disposable containers. PostgreSQL, knowledge files, artifacts, backups, telemetry, and configuration SHALL use explicit local folders mounted into their assigned containers. Container replacement SHALL preserve those folders. Engine-managed volumes SHALL NOT be the only durable storage location.

#### Scenario: Replace dedicated containers

- **WHEN** an owner replaces the application and database containers using the same approved storage plan
- **THEN** retained PostgreSQL records and user and project artifacts remain available at their recorded local roots

#### Scenario: Unavailable state folder

- **WHEN** a configured persistent folder is missing, unavailable, or mounted at the wrong destination after setup
- **THEN** readiness fails without selecting another folder or initializing an empty replacement database

#### Scenario: Hosted user spaces

- **WHEN** members use a hosted Titan with an operator-owned local state root
- **THEN** each private user scope remains separate and caller-supplied paths cannot create host mounts

### Requirement: Checked storage mounts

Titan SHALL check local roots, installation ownership, permissions, mount destinations, and access modes before startup or relocation. PostgreSQL data SHALL mount only into its database container. The server SHALL NOT gain access to another scope through a parent directory mount.

#### Scenario: Inspect effective storage

- **WHEN** an authorized owner inspects storage through the dashboard or MCP
- **THEN** Titan shows user and project scope, configured roots, effective mounts, owners, health, and permitted recovery actions

#### Scenario: Unsafe or competing root

- **WHEN** a storage plan uses a symbolic link, an overlapping private mount, or a database root owned by another live installation
- **THEN** setup refuses the plan without changing either installation's data

#### Scenario: Relocate persistent data

- **WHEN** an owner approves moving a state root
- **THEN** Titan checks a backup, drains affected work, verifies copied state, and retains a tested recovery path before switching mounts

### Requirement: Helm installation keeps the same service boundary

Titan SHALL provide templated Helm charts and local build and hosting commands for Kubernetes. Each installation SHALL contain one Titan server and one PostgreSQL database. The charts SHALL NOT add workers, queues, collectors, or other application services. Persistent volumes SHALL retain database state and user and project artifacts. Hosted readiness SHALL require checked authentication and encrypted ingress.

#### Scenario: Build and install locally

- **WHEN** a developer builds the local images and installs the chart into the local test cluster
- **THEN** API, MCP, SDK, skills, dashboard, SSE, and scoped knowledge checks pass through the installed server

#### Scenario: Replace pods and retain knowledge

- **WHEN** Kubernetes replaces the application and database pods using their retained volumes
- **THEN** authorized clients can read the same knowledge revisions and artifacts without reseeding removed starters

#### Scenario: Invalid chart or insecure hosted access

- **WHEN** chart values add an extra application service or omit required hosted identity or encryption settings
- **THEN** chart checks or service readiness fail without exposing a ready distributed installation
