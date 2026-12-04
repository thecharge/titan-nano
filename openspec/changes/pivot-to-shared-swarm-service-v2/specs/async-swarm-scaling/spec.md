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

#### Scenario: Reconnect after server replacement

- **WHEN** a client reconnects to the replacement Titan server using its last retained event cursor
- **THEN** the service resumes the authorized stream without relying on the earlier server's memory

#### Scenario: Grant revoked during SSE

- **WHEN** a member loses access while an SSE subscription remains open
- **THEN** the service closes protected delivery and later reconnects cannot replay forbidden events

### Requirement: Bounded execution inside Titan

The service SHALL isolate request handling from ingestion, solver, inference, and repository work. Server execution modules, queues, connections, subscribers, and output buffers SHALL have configured bounds and workspace fairness. Titan SHALL add no worker service or container.

#### Scenario: Slow subscriber and busy solver

- **WHEN** one subscriber reads slowly while solver operations reach their configured limit
- **THEN** other permitted requests progress and the slow stream recovers through bounded disconnect and replay

#### Scenario: Admission capacity exhausted

- **WHEN** a submission exceeds queue or workspace capacity
- **THEN** the service returns explicit backpressure without acknowledging work that was not durably admitted

### Requirement: Measured server and pipeline scaling

Qualification SHALL measure the complete workload across Titan servers, bounded execution modules, PostgreSQL, embedded ingress, and storage against predeclared objectives. Reports SHALL retain throughput, latency, resource use, contention, stream lag, failure recovery, and pending limits.

#### Scenario: Server loss during ingestion

- **WHEN** a load run changes module capacity and loses a Titan server with committed ingestion tasks
- **THEN** the report measures recovery and preserved outcomes without duplicate accepted results

#### Scenario: Insufficient capacity evidence

- **WHEN** only a single handler benchmark passed without ingestion or stream load
- **THEN** the report cannot claim the full pipeline meets its scaling objectives

### Requirement: Bounded retries and failed-job recovery

Titan SHALL store failed jobs in PostgreSQL after their retry limit. This store is the dead letter queue. Each record SHALL retain its scope, cause, attempts, input links, and safe next actions. Manual replay SHALL check current grants and stable effect keys. It SHALL not duplicate completed external effects.

#### Scenario: Exhaust a retry limit

- **WHEN** a job reaches its retry limit or has an invalid input that cannot be retried
- **THEN** Titan stops scheduling it and exposes its failed record through MCP, API, SDK, streams, and the dashboard

#### Scenario: Replay a failed job

- **WHEN** an authorized user corrects a failed job and requests replay
- **THEN** Titan records the new attempt and preserves the earlier failure and completed effect keys

### Requirement: Stop recursive work and trigger loops

Titan SHALL carry a bounded cause chain across workflows, automations, ingestion, knowledge updates, and federation. It SHALL enforce depth, repeated-target, time, step, and attempt limits before admitting each new action. Limits SHALL survive restart. A blocked loop SHALL produce a scoped failed-job record and visible diagnostics.

#### Scenario: Knowledge update triggers itself

- **WHEN** an automation writes knowledge that would trigger the same cause chain again
- **THEN** Titan blocks the repeat before effects occur and records why it stopped

#### Scenario: Loop crosses servers

- **WHEN** a cause chain returns through a second Titan server after restart
- **THEN** saved cause and effect keys stop repeated admission within the configured limits

#### Scenario: Emulate a recursive workflow

- **WHEN** a user tests a recursive workflow or trigger graph
- **THEN** emulation reports the stopped path and the same configured limits without sending external effects
