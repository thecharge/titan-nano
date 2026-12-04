## ADDED Requirements

### Requirement: Mandatory OpenTelemetry across the lifecycle

Titan SHALL instrument traces, metrics, and structured logs using OpenTelemetry across API, MCP, SDK, queues, execution modules, ingestion, evidence, calibration, harnesses, configuration, and upgrades. Accepted releases SHALL include tested telemetry coverage.

#### Scenario: Observe a complete distributed journey

- **WHEN** a packaged SDK starts work that crosses MCP operations, queue delivery, ingestion, and remote execution
- **THEN** retained signals correlate each instrumented stage with its operation and attempt identifiers

#### Scenario: Missing required instrumentation

- **WHEN** a required pipeline stage emits no expected trace or operational measurements
- **THEN** telemetry coverage fails before complete delivery is claimed

### Requirement: Cross boundary telemetry context

The service SHALL propagate checked trace context through HTTP, MCP transport bindings, durable messages, execution retries, and executor reports. Trace context SHALL never grant authority, and retries SHALL remain distinguishable from original attempts.

#### Scenario: Trace a retried assignment

- **WHEN** a queued task retries on another admitted attempt
- **THEN** its spans retain causal links while each attempt has a distinct identity and result

#### Scenario: Untrusted telemetry context

- **WHEN** a caller supplies trace baggage containing a credential or forged workspace grant
- **THEN** Titan drops forbidden context and never uses telemetry attributes to authorize access

### Requirement: Local telemetry collection and failure visibility

Titan SHALL collect OpenTelemetry signals inside its server and store queryable traces, metrics, and logs in PostgreSQL. It SHALL add no collector or telemetry storage service and require no paid external account. Export queues, retention, sampling, and attribute growth SHALL be bounded, and outages SHALL expose lost or delayed signals.

#### Scenario: Collector unavailable

- **WHEN** collection inside Titan or PostgreSQL telemetry storage fails while product work continues
- **THEN** bounded exporters report degraded telemetry and the dashboard distinguishes missing signals from healthy inactivity

#### Scenario: Sampling removes acceptance evidence

- **WHEN** a sampling rule would remove the only record of a task decision or proof outcome
- **THEN** Titan retains the authoritative audit and evidence record independently of sampled telemetry

### Requirement: Telemetry within the Titan dashboard

The dashboard SHALL provide scoped trace, metric, and log views, filters, correlations, telemetry collection health, and links from problems, workflows, swarms, ingestion, and upgrades. Telemetry settings SHALL use the same complete configuration controls.

#### Scenario: Inspect slow workflow in dashboard

- **WHEN** a user opens a workflow with a delayed ingestion stage
- **THEN** the dashboard connects its stage timeline to traces, logs, queue measurements, and current telemetry collection health

#### Scenario: Foreign telemetry query

- **WHEN** a user changes a trace filter to another workspace identifier
- **THEN** the service denies disclosure even if the underlying telemetry store contains both workspaces
