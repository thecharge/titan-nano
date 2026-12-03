## ADDED Requirements

### Requirement: Identical scope language comparison

The assessment SHALL compare TypeScript, Python, Go, and Rust against the same complete compliance matrix, workloads, resources, and acceptance criteria. The workloads SHALL include extension admission, independent updates, and provider synchronization. No candidate SHALL omit required capabilities or exclude external worker costs from pipeline measurements.

#### Scenario: Comparable complete workloads

- **WHEN** candidate runs exercise MCP, SSE, storage, ingestion, evidence, proof integration, SDK, and failure recovery
- **THEN** the report retains versions, hardware, inputs, raw results, and comparable resource accounting

#### Scenario: Scope reduced for candidate

- **WHEN** a candidate benchmark leaves out provenance, streaming, or another mandatory layer
- **THEN** that result cannot establish compliance or win the complete-system assessment

### Requirement: One justified runtime decision

The assessment SHALL name one winner with evidence, mandatory gate results, scoring, trade-offs, migration effort, maintainability, and deliverability. Backend selection SHALL wait for this report, and missing evidence SHALL remain pending.

#### Scenario: Evidence based winner

- **WHEN** all mandatory comparison evidence is available under predeclared decision rules
- **THEN** the report selects one runtime and explains why the others lose without changing scope

#### Scenario: Unmeasured language preference

- **WHEN** a candidate is preferred based only on language reputation or existing repository code
- **THEN** the decision remains pending rather than treating that preference as the required assessment
