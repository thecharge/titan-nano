## ADDED Requirements

### Requirement: One operation contract

The service SHALL expose each v2 operation through one registry and shared policy pipeline for HTTP and MCP clients. HTTP is the web request protocol. MCP is the Model Context Protocol used by agent tools.

One Titan server SHALL expose MCP, the HTTP API, asynchronous streams, and the skills protocol. API means application programming interface. Skills discovery, reads, and authoring SHALL remain built into this server. Each interface SHALL use the same registered contracts and current permissions. Each installation SHALL run this server without separate Titan worker services.

#### Scenario: Equivalent requests

- **WHEN** an authorized client reads the same skill revision through HTTP and MCP
- **THEN** both return the same authorized fields and revision using the registered output schema

#### Scenario: Missing policy implementation

- **WHEN** an operation declares a required policy whose implementation is missing
- **THEN** both transports refuse execution before the operation changes state

#### Scenario: One server exposes all interfaces

- **WHEN** a client connects to one running Titan server
- **THEN** it can use permitted MCP tools, API operations, streams, and skills through that server

#### Scenario: Access revoked during a stream

- **WHEN** a member loses access while receiving events or reading skills
- **THEN** the server stops protected delivery and rejects protected replay and skill reads

### Requirement: One server and one database

Each installation SHALL run one Titan server and one PostgreSQL database only. Titan SHALL NOT require additional containers, separate worker services, or orchestration. The server SHALL own catalog authoring, ingestion, telemetry, updates, and every other product capability. Any proposed addition outside this boundary SHALL require owner approval before implementation.

#### Scenario: Complete installation boundary

- **WHEN** an owner starts a complete local or hosted Titan installation
- **THEN** all product capabilities use its one server and one database without additional containers or services

#### Scenario: Hidden infrastructure dependency

- **WHEN** a required capability needs another container, service, or orchestration component
- **THEN** complete delivery fails and implementation of that addition waits for owner approval

### Requirement: Conditional and repeatable writes

The service SHALL require expected revisions for updates and request keys for repeatable mutations. A request key identifies one intended mutation within its caller and workspace scope.

#### Scenario: Repeated creation

- **WHEN** the same caller repeats a create request with the same key and payload
- **THEN** the service returns the original record without creating another revision

#### Scenario: Conflicting request

- **WHEN** a caller reuses a request key with different content or updates an old revision
- **THEN** the service returns a conflict and preserves the current record

### Requirement: Bounded asynchronous operations

The service SHALL bound request size and list pagination and return a durable operation identifier for queued work.

#### Scenario: Client without task extension

- **WHEN** an MCP client without the Tasks extension submits ingestion
- **THEN** it receives an operation identifier and can retrieve status through ordinary tools after reconnecting

#### Scenario: Excessive payload

- **WHEN** a request exceeds the configured byte limit
- **THEN** the service rejects it before parsing or dispatching work beyond that limit

### Requirement: Explicit protocol compatibility

The service SHALL publish and test a version matrix for HTTP schemas, MCP revisions, extensions, and client adapters.

#### Scenario: Negotiated extension

- **WHEN** a client negotiates a tested Tasks extension
- **THEN** the adapter maps it to the same durable operations used by ordinary status tools

#### Scenario: Incompatible client

- **WHEN** a client requests an unsupported protocol revision
- **THEN** the service returns a compatibility error without starting work

### Requirement: Generated interface contracts

The service SHALL derive OpenAPI descriptions, typed client bindings, and operation skill guidance from the operation registry and check them against MCP schemas. OpenAPI describes the available HTTP operations.

#### Scenario: Matching generated contract

- **WHEN** a developer generates clients and interface descriptions
- **THEN** every exposed operation matches the registry's input, output, and authorization declarations

#### Scenario: Schema drift

- **WHEN** an adapter publishes a field absent from the registered schema
- **THEN** contract verification fails before release

### Requirement: Complete lifecycle on one MCP

One MCP service SHALL expose KB, personas, skills, workflows, channels, blackboards, specifications, priorities, backlog, tasks, campaigns, steering, recalibration, evidence, verification, telemetry, configuration, updates, delivery, and operations. HTTP, SDK, CLI, and dashboard SHALL use the same registered contracts.

#### Scenario: Discover the full lifecycle

- **WHEN** an authorized fresh client discovers the configured MCP service
- **THEN** it finds all permitted lifecycle operation families without installing another planning or catalog service

#### Scenario: External planner required

- **WHEN** a normal specification or backlog operation requires an OpenSpec binary or external planning service
- **THEN** self-sufficiency acceptance fails

### Requirement: Find the running Titan installation

Titan SHALL expose an `about` MCP tool, a registered API operation, and a GET `/about` endpoint. They SHALL return the running version, dashboard URL, MCP URL, and basic health checks. Checks SHALL cover current workspace access and recorded activity export failures. Replies SHALL exclude credentials and private file paths. The dashboard SHALL show the same information on an About page. A ready reply SHALL NOT claim complete product delivery.

#### Scenario: Harness finds the dashboard

- **WHEN** an installed harness calls `about` through MCP, HTTP, or the SDK
- **THEN** it receives the running version and dashboard URL from the same registered contract

#### Scenario: Basic check fails

- **WHEN** the database cannot be reached or activity exports have failed
- **THEN** about reports that attention is needed without printing saved credentials

#### Scenario: Access is removed

- **WHEN** a caller loses workspace access
- **THEN** the endpoint, MCP tool, and dashboard About page refuse the protected reply

### Requirement: Installed plugin can prepare and start Titan

The installed plugin SHALL provide bootstrap, start, doctor, and about commands. Bootstrap SHALL save private settings outside the plugin and preserve them on retry. It SHALL use an existing PostgreSQL database or prepare one container through Docker or Podman. Start SHALL run the same Titan server with the saved settings. Doctor SHALL check the server and database without changing saved data or printing credentials. Installation SHALL explain how to keep the process running and reconnect an MCP client after startup. User and project state folders SHALL remain explicit.

#### Scenario: First installed start

- **WHEN** an owner installs the plugin, runs bootstrap, and runs start
- **THEN** the same server starts from private saved settings and about returns its dashboard URL

#### Scenario: Repeat setup and inspect a stopped server

- **WHEN** an owner repeats bootstrap and later runs doctor after stopping Titan
- **THEN** saved settings remain unchanged and doctor reports the stopped server with a next action

#### Scenario: Unsafe or foreign installation

- **WHEN** setup finds a shared state folder, symbolic link, or database container owned by another installation
- **THEN** it refuses the change and keeps existing data

### Requirement: Explicit HTTP API versions

Titan SHALL publish versioned HTTP routes and a current API version header through the shared registry. The SDK SHALL select a checked API version. OpenAPI SHALL identify current routes and any retained legacy aliases. Unsupported path or header versions SHALL fail before work starts. MCP protocol negotiation SHALL remain separate from HTTP schema versions.

#### Scenario: Use current and retained API paths

- **WHEN** a client calls a current versioned route or a declared legacy alias
- **THEN** Titan applies the same operation contract and returns its current API version

#### Scenario: Refuse an unsupported API version

- **WHEN** a client requests an unsupported path or header version
- **THEN** Titan returns a version error without dispatching the operation

#### Scenario: Reject a mismatched server version

- **WHEN** an SDK receives a response that names another API version
- **THEN** the SDK closes the response and returns a version error instead of accepting its data

### Requirement: Bounded retry and request recovery

The SDK SHALL bound attempts, backoff, total call time, response bytes, and cancellation. Only checked reads and writes with retained request keys SHALL repeat automatically. Retries SHALL preserve the original checked body and request key. Permanent errors and unsupported versions SHALL not trigger retries. A server wait beyond the retry limit SHALL return failure instead of retrying early.

#### Scenario: Retry after a lost write reply

- **WHEN** the server commits a write but a local failure hides its reply
- **THEN** a bounded retry returns the saved result without another record

#### Scenario: Stop after the configured attempt limit

- **WHEN** temporary failures continue until the attempt limit is reached
- **THEN** the SDK returns failure and sends no additional request

#### Scenario: Cancel a retry wait

- **WHEN** the caller cancels or the total call deadline expires during backoff
- **THEN** the SDK stops waiting and sends no further attempt

#### Scenario: Refuse an excessive server retry wait

- **WHEN** Retry-After asks for a wait beyond the checked client limit
- **THEN** the SDK returns the failed response and does not retry before that wait

### Requirement: Discover current server capabilities

Titan SHALL expose GET `/capabilities`, the `capabilities.list` API operation, and the `capabilities_list` MCP tool through shared contracts. The installed SDK and dashboard SHALL expose the same registered operations. Results SHALL include versions, contract URLs, tool names, descriptions, current role access, feature switches, and stream availability. Discovery SHALL use current workspace grants and bounded search and pagination. Each operation SHALL enforce the same role policy used by discovery. Discovery SHALL not describe planned operations as implemented.

#### Scenario: Compare discovered operations

- **WHEN** an authorized client reads capabilities through HTTP, MCP, SDK, and the dashboard
- **THEN** the registered tools and API contracts agree and discovery includes its own operation

#### Scenario: Change capability access without restarting

- **WHEN** an owner changes a feature switch or a member becomes a reader
- **THEN** the next discovery reply shows current availability and operation calls enforce the same role policy

#### Scenario: Refuse unsafe discovery requests

- **WHEN** a caller loses access, uses a foreign origin, or submits invalid search or pagination fields
- **THEN** discovery refuses the request without revealing protected workspace records

#### Scenario: Page current capabilities

- **WHEN** a client filters operation names, tool names, or descriptions and requests a bounded page
- **THEN** discovery returns matching operations with the next offset and current contract addresses
