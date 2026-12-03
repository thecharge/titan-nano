## ADDED Requirements

### Requirement: Complete reference compliance inventory

Delivery SHALL inventory every scratch-pad capability and layer, Titan practice, monorepo rule, coding standard, and calibrated user requirement. Each item SHALL map to implementation, tests, evidence, and a passing or pending state without silent exclusions.

#### Scenario: Audit all reference layers

- **WHEN** a reviewer opens the compliance inventory
- **THEN** every reference item has an owner, acceptance condition, and evidence status for the complete product

#### Scenario: Unmapped reference capability

- **WHEN** a reference capability has no mapped implementation or acceptance evidence
- **THEN** the compliance gate fails rather than treating that capability as optional

### Requirement: Blocking engineering and formal practices

The local delivery pipeline SHALL enforce required ownership, types, boundaries, dependencies, formatting, secrets, hooks, tests, coverage, formal verification, and documentation rules. GitHub Actions and paid model inference SHALL NOT participate in automated verification.

#### Scenario: Complete local verification

- **WHEN** the prepared local pipeline runs for a release candidate
- **THEN** every required engineering, formal, test, SDK, and document phase produces retained results

#### Scenario: Bypassed required engineering gate

- **WHEN** a pipeline omits a required coding rule or disables its negative fixture
- **THEN** delivery fails despite passing feature demonstrations

### Requirement: Integrated complete user journeys

Acceptance SHALL exercise the entire specification-to-operations journey with people, local and remote harnesses, channels, blackboards, KB, catalogs, campaigns, evidence, SDK, and dashboard. Failure, concurrency, restart, upgrade, and rollback SHALL be included.

#### Scenario: Complete collaborative delivery and recovery

- **WHEN** a clean team installation completes a problem, ingests corroborated evidence, delivers its candidate, and resolves a linked incident
- **THEN** all service, SDK, browser, formal, recovery, and generated-document results remain traceable to that journey

#### Scenario: Passing isolated components only

- **WHEN** individual services pass but the combined multiplayer SDK and dashboard journey fails
- **THEN** whole-product acceptance remains failed rather than claiming delivery from component results

### Requirement: Fitness and deliverability report

Delivery SHALL include a full compliance, fit-for-purpose, fit-for-use, and deliverability report for the agreed scope. It SHALL distinguish specification, local tests, real host results, live qualification, remaining defects, and blocked release conditions.

#### Scenario: Review actual product fitness

- **WHEN** a reviewer reads the delivery report
- **THEN** each intended user journey and operational objective has evidence, limitations, and an explicit acceptance result

#### Scenario: Missing intended use evidence

- **WHEN** the service passes local stubs but a required actual host or user journey remains untested
- **THEN** the report preserves the missing result and cannot claim complete fitness or readiness

### Requirement: Complete steering and operations journey

Acceptance SHALL combine KB-guided steering, multiplayer recalibration, OpenTelemetry, every dashboard capability and configuration control, rolling discovery, and upgrade recovery in the complete SDK and browser flow. Passing isolated controls SHALL NOT substitute for this integrated result.

#### Scenario: Integrated control and upgrade journey

- **WHEN** a team recalibrates work, changes configuration, diagnoses telemetry, and upgrades Titan while harnesses have retained assignments
- **THEN** the SDK and dashboard retain consistent revisions, applied states, evidence, telemetry links, and recovered work across the service restart

#### Scenario: Dashboard loses upgrade state

- **WHEN** the service restarts during an upgrade and the dashboard cannot retrieve its operation or retained work state
- **THEN** complete acceptance fails despite individually passing setting and update checks
