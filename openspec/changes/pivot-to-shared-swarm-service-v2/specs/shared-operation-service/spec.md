## ADDED Requirements

### Requirement: One operation contract

The service SHALL expose each v2 operation through one registry and shared policy pipeline for HTTP and MCP clients. HTTP is the web request protocol. MCP is the Model Context Protocol used by agent tools.

#### Scenario: Equivalent requests

- **WHEN** an authorized client reads the same skill revision through HTTP and MCP
- **THEN** both return the same authorized fields and revision using the registered output schema

#### Scenario: Missing policy implementation

- **WHEN** an operation declares a required policy whose implementation is missing
- **THEN** both transports refuse execution before the operation changes state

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
