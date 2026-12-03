## ADDED Requirements

### Requirement: Whole stack TypeScript ownership

Titan SHALL use TypeScript for its entire owned application and delivery stack in one monorepo. This includes services, workers, ingestion, orchestration, dashboard, CLI, SDK, plugins, adapters, tests, document generation, and release tooling. Production paths SHALL exclude separate Python, Go, and Rust application services and scripts. SQL, declarative infrastructure, formal models, proof source, and packaged vendor engines SHALL retain checked dependency boundaries. Historical research SHALL remain outside production dependency paths.

#### Scenario: Complete ownership inventory

- **WHEN** the delivery check inspects all runtime, build, test, document, and release entry points
- **THEN** each owned executable implementation uses TypeScript and each permitted dependency has a recorded boundary

#### Scenario: Hidden second application language

- **WHEN** a TypeScript worker delegates ingestion or document generation to a custom Python script
- **THEN** the ownership check fails even when that script runs inside the same container

### Requirement: Complete stack qualification

The assessment SHALL qualify the complete TypeScript stack against every mandatory capability and practice. Workloads SHALL include MCP, SSE, storage, ingestion, evidence, proof integration, SDK, extensions, federation, provider synchronization, and recovery. Measurements SHALL include all worker and vendor engine costs. Missing or failed evidence SHALL block the affected fitness and release claim. The earlier four-language comparison SHALL NOT remain a prerequisite for implementation.

#### Scenario: Comparable complete workloads

- **WHEN** the release workload exercises the complete declared pipeline
- **THEN** its report retains versions, hardware, inputs, raw results, resource accounting, and mandatory acceptance outcomes

#### Scenario: Scope reduced for candidate

- **WHEN** a release measurement leaves out provenance, streaming, or another mandatory layer
- **THEN** that result cannot establish complete compliance or fitness

#### Scenario: Language decision without delivery evidence

- **WHEN** the report records the user-selected TypeScript stack before full acceptance passes
- **THEN** it records the language decision as settled and the missing delivery evidence as pending
