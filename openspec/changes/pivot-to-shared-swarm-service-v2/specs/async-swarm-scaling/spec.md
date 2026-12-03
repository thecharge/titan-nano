## ADDED Requirements

### Requirement: Mandatory async streams and SSE

The service SHALL provide async request processing, MCP protocol streaming, and server-sent events for scoped live updates. Streams SHALL use durable event identity, sequence, operation, attempt, and schema metadata.

#### Scenario: Observe incremental work

- **WHEN** a person watches an ingestion operation while a harness receives task events
- **THEN** both receive incremental authorized updates before the operation completes

#### Scenario: Buffered proxy response

- **WHEN** ingress buffers a required live stream until work completes
- **THEN** streaming acceptance fails despite a successful final response

### Requirement: Replay and long lived authority

Streams SHALL offer heartbeats, retained-cursor replay, explicit retention gaps, and scoped snapshot recovery. Long-lived subscriptions SHALL recheck access, and client disconnect SHALL NOT silently cancel durable work.

#### Scenario: Reconnect through another replica

- **WHEN** a client reconnects to a different API replica using its last retained event cursor
- **THEN** the service resumes the authorized stream without relying on the earlier replica's memory

#### Scenario: Grant revoked during SSE

- **WHEN** a member loses access while an SSE subscription remains open
- **THEN** the service closes protected delivery and later reconnects cannot replay forbidden events

### Requirement: Bounded independent worker pools

The service SHALL isolate request handling from ingestion, solver, inference, and repository work. Worker pools, queues, connections, subscribers, and output buffers SHALL have configured bounds and workspace fairness.

#### Scenario: Slow subscriber and busy solver

- **WHEN** one subscriber reads slowly while solver workers reach their configured limit
- **THEN** other permitted requests progress and the slow stream recovers through bounded disconnect and replay

#### Scenario: Admission capacity exhausted

- **WHEN** a submission exceeds queue or workspace capacity
- **THEN** the service returns explicit backpressure without acknowledging work that was not durably admitted

### Requirement: Measured replica and pipeline scaling

Qualification SHALL measure the complete workload across API replicas, worker pools, PostgreSQL, ingress, and storage against predeclared objectives. Reports SHALL retain throughput, latency, resource use, contention, stream lag, failure recovery, and pending limits.

#### Scenario: Replica loss during ingestion

- **WHEN** a load run adds workers and loses an API replica with committed ingestion tasks
- **THEN** the report measures recovery and preserved outcomes without duplicate accepted results

#### Scenario: Insufficient capacity evidence

- **WHEN** only a single handler benchmark passed without ingestion or stream load
- **THEN** the report cannot claim the full pipeline meets its scaling objectives
