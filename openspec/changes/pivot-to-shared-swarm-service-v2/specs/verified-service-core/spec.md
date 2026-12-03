## ADDED Requirements

### Requirement: Repository-owned coordination models

The repository SHALL contain formal state models for task ownership, fencing, duplicate results, cancellation, revocation, publication, and shared budget reservations. Models SHALL also cover specification invalidation, backlog readiness, blackboard revision conflicts, stream revocation, release authorization, live steering, configuration revision guards, upgrade admission, drain, and recovery. Model checks SHALL declare finite bounds, progress assumptions, properties, and complete or incomplete exploration status.

Extension models SHALL check activation, revocation, drain, stale callback rejection, and single outcome commit at the core boundary.

Turn models SHALL check demand dependencies, single parent resumption, persona separation, stale challenge evidence, and arbitration revision guards.

#### Scenario: Completed coordination check

- **WHEN** the configured model checker completes its declared state exploration
- **THEN** the report records checked invariants, progress assumptions, bounds, model digest, and result

#### Scenario: Broken fencing rule

- **WHEN** a negative model variant permits an expired executor to commit over a newer lease
- **THEN** verification produces a retained counterexample and fails the affected gate

### Requirement: Verified executable decisions

Critical grant intersection, lease-result acceptance, exact budget arithmetic, and arbitration admission guards SHALL have proved executable implementations used by the service. Proofs SHALL establish declared preconditions, postconditions, and termination without skipped verification or admitted claims.

#### Scenario: Executed verified module

- **WHEN** the application build imports a generated verified decision module
- **THEN** its source, compiler, runtime, generated digest, and proved properties match the retained build report

#### Scenario: Detached or edited implementation

- **WHEN** generated decision code changes without matching verified source and regeneration evidence
- **THEN** build verification fails rather than accepting proof of another implementation

### Requirement: Implementation trace checks

Database and MCP integration checks SHALL compare observed transitions with the formal model and test current-state transaction guards.

#### Scenario: Revocation races with result

- **WHEN** a PostgreSQL test revokes an executor grant before its result transaction commits
- **THEN** the result is rejected and the retained trace contains only permitted model transitions

#### Scenario: Unsafe boundary conversion

- **WHEN** a transport supplies a budget value that cannot be represented under the verified module's input contract
- **THEN** schema checks reject it without silently rounding or invoking the proved decision with invalid input

### Requirement: Scoped verification through MCP

The shared registry SHALL expose property discovery, approved check requests, operation status, reports, and counterexamples through HTTP and MCP. Check requests SHALL select approved definitions and run with bounded resources rather than arbitrary commands.

#### Scenario: Request workflow verification

- **WHEN** an authorized author requests the registered verification checks for a workflow revision
- **THEN** MCP returns a durable operation identifier and scoped reports after completion

#### Scenario: Arbitrary checker command

- **WHEN** a caller supplies an unregistered shell command or another workspace's proof path
- **THEN** the service rejects the request before starting a verification process

### Requirement: Build-bound proof gates

Required verification reports SHALL bind source, artifact revision, generated code, service image, tool images, properties, assumptions, and configuration. Only the trusted verification runner SHALL issue accepted results.

#### Scenario: Required check unresolved

- **WHEN** a required proof times out, is missing, or explores only part of its declared model
- **THEN** publication and release remain blocked with an unresolved result

#### Scenario: Forged or stale proof report

- **WHEN** authored content submits its own passing verdict or the service image differs from the attested build
- **THEN** the service refuses to use that report for publication or release

### Requirement: Explicit proof scope and tool compatibility

The repository SHALL retain its verified-code compatibility result, proof scope, trusted assumptions, and unverified boundaries. It SHALL not label finite model exploration or passing integration tests as proof of the whole codebase.

#### Scenario: Supported generated runtime

- **WHEN** the proof-tool spike verifies and compiles the chosen decision module
- **THEN** its selected-runtime integration, dependencies, and exact arithmetic pass on both declared container architectures before adoption

#### Scenario: Unsupported compiler target

- **WHEN** the selected proof compiler cannot produce a compatible executable module
- **THEN** implementation pauses that tool choice for review without replacing the proof requirement with ordinary tests
