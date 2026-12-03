## ADDED Requirements

### Requirement: Versioned extension contracts

Titan SHALL admit declarative additions and isolated executable plugins through a published versioned extension contract. A manifest SHALL declare identity, owner, artifact digest, contract and core compatibility, dependencies, operations, events, settings, permissions, state, and health checks. Additions SHALL extend the same MCP registry rather than require another user-facing MCP endpoint.

#### Scenario: Compatible private team extension

- **WHEN** a team submits a compatible extension with its checked manifest
- **THEN** Titan registers its namespaced capabilities through the existing MCP, SDK, and dashboard without rebuilding the core

#### Scenario: Incompatible or colliding manifest

- **WHEN** an extension requests an unsupported contract or an existing protected operation name
- **THEN** Titan refuses activation and reports the incompatible field or namespace conflict

### Requirement: Scoped extension conformance

An extension-only addition or update SHALL require extension conformance, boundary checks, and affected dependency acceptance rather than repeating whole-product qualification. Its report SHALL bind exact artifacts, contracts, grants, checks, and affected dependencies. Unchanged core evidence SHALL remain valid within its recorded scope. Changed core or shared contracts SHALL trigger their applicable repository gates. Third-party plugins need not adopt Titan internal implementation rules.

#### Scenario: Independent extension release

- **WHEN** only a plugin artifact changes within unchanged declared contracts and verified boundaries
- **THEN** Titan checks that plugin and affected consumers, retains unchanged core evidence, and requires no core rebuild or full Titan compliance rerun

#### Scenario: Hidden core change

- **WHEN** a proposed extension update changes core code or a shared contract
- **THEN** the impact check selects the affected core gates and refuses the extension-only qualification path

### Requirement: Isolated execution and current authority

Executable plugins SHALL run in restricted Docker workers with bounded resources, checked network access, and scoped credentials. They SHALL have no core database-owner access, host socket, unrestricted repository mount, or authority to issue passing Titan verdicts. Declarative skills, personas, workflows, and knowledge additions SHALL use their existing catalog checks. External content SHALL remain untrusted input subject to ingestion and arbitration gates.

#### Scenario: Scoped provider event

- **WHEN** a plugin submits a checked provider event within its workspace grant
- **THEN** Titan retains provenance and a proposed lifecycle action and applies current permissions before committing it

#### Scenario: Authority or isolation escape

- **WHEN** a plugin requests another workspace secret, protected core state, or an acceptance override
- **THEN** Titan denies the request, retains the refusal, and leaves core decisions unchanged

### Requirement: Independent extension lifecycle and updates

Titan SHALL expose discover, import, install, configure, check, enable, disable, update, roll back, export, and remove operations for extensions. Updates SHALL verify trusted artifacts, compatibility, dependencies, permissions, migrations, and health before activation. Plugin update policy SHALL be separate from core self-upgrade policy. Worker deployment SHALL use the restricted controller and reject undeclared privileges. Permission increases require explicit approval; waiting operations retain their pinned revision or enter a visible migration state.

#### Scenario: Compatible plugin update during work

- **WHEN** an approved plugin update arrives while turns use its earlier revision
- **THEN** Titan stages and checks the update, drains or preserves pinned work, and activates only that plugin with retained history

#### Scenario: Failed activation or new privilege

- **WHEN** an update fails health checks or requests a new credential scope
- **THEN** Titan preserves the active compatible revision and requires repair or explicit scope approval without silently widening authority

### Requirement: Durable provider events and external effects

Provider ingress SHALL verify provider-specific authenticity, installation identity, workspace mapping, event type, size, and replay conditions before trusted processing. Titan SHALL persist accepted events before acknowledgement and reconcile duplicates, gaps, reordering, rate limits, retries, and uncertain external effects. Source identifiers and revisions SHALL prevent synchronization loops and foreign identity impersonation. External writes require grants and recorded approval policy.

#### Scenario: Duplicate delivery after restart

- **WHEN** a provider retries a retained event after the plugin worker restarts
- **THEN** Titan reuses the event outcome and reconciles any uncertain external write before retrying it

#### Scenario: Forged callback or unmapped user

- **WHEN** a callback fails authenticity checks or its actor has no authorized Titan identity mapping
- **THEN** Titan rejects the forged event or refuses the requested privileged action without treating provider membership as Titan authority

### Requirement: Complete extension controls and client discovery

Every extension capability and setting SHALL have generated usable dashboard controls, MCP discovery, and installed SDK access through the shared registry. The dashboard SHALL show source, trust, permissions, versions, compatibility, health, pending work, update history, and retained evidence. Plugin install or removal SHALL refresh client discovery without requiring a core or SDK rebuild. Telemetry and audit records SHALL identify the plugin revision and workspace.

#### Scenario: Discover a newly installed operation

- **WHEN** a compatible plugin activates after the SDK consumer and dashboard are installed
- **THEN** the existing clients discover its schema and usable controls and invoke it under current grants without rebuilding

#### Scenario: Remove a depended-on plugin

- **WHEN** an authorized owner removes an extension used by a pinned workflow
- **THEN** Titan reports affected dependencies, blocks or drains affected work, and retains readable history without dispatching missing operations

### Requirement: Initial code hosting integrations

The initial delivery SHALL include separately packaged GitHub and GitLab adapters using the extension contract. Each SHALL map authorized issues and change proposals to native demands and evidence, reconcile updates, and publish authorized review links and results. GitHub SHALL use scoped App installation access. GitLab SHALL declare tested hosted and self-managed versions, token modes, and webhook verification. GitHub Actions SHALL remain excluded.

#### Scenario: GitHub demand to reviewed candidate

- **WHEN** an authorized GitHub issue enters a configured workspace
- **THEN** Titan plans persona turns, retains independent challenge evidence, and writes authorized issue or pull-request updates bound to the exact candidate

#### Scenario: GitLab instance and delivery recovery

- **WHEN** a configured self-managed GitLab sends a duplicate merge-request event while credentials rotate
- **THEN** the adapter verifies the declared delivery mode, isolates the configured instance, and reconciles one native outcome without leaking or reusing revoked credentials

### Requirement: Initial work tracking and collaboration integrations

The initial delivery SHALL include separately packaged Jira Cloud and Slack adapters. Jira SHALL link issues, native priorities, comments, and allowed transitions through checked OAuth access, webhook renewal, and conflict rules. Slack SHALL provide linked threads, status, scoped requests, and attributed responses using Socket Mode locally and verified HTTP events when hosted. Titan SHALL retain arbitration and native lifecycle authority in every integration.

#### Scenario: Jira issue and workflow conflict

- **WHEN** a mapped Jira issue requests a transition that its current workflow or Titan policy forbids
- **THEN** Titan retains the linked demand and explains the refusal without inventing a universal status mapping or overriding either authority

#### Scenario: Slack response to a waiting turn

- **WHEN** a mapped authorized user answers a scoped request from its linked Slack thread
- **THEN** Titan checks the request revision and actor, resumes it once, and records the response without treating a chat message as blanket approval

### Requirement: Executable extension authoring examples

Delivery SHALL include a declarative extension example, an isolated adapter starter, and complete examples for each initial provider. A local conformance kit SHALL check schemas, grants, events, faults, upgrades, rollback, client controls, and affected evidence without GitHub Actions. Generated guides SHALL come from clean-consumer Docker journeys. Provider acceptance SHALL use mocked servers and services based on pinned provider documentation, schemas, and SDK contracts. Installed SDK clients SHALL exercise the mocks over real transport, including authentication, pagination, retries, webhooks, and Socket Mode where declared. Missing vendor SDKs SHALL require an explicit client contract and evidence rather than a silent skipped check. Contract drift and unexpected external network access SHALL fail acceptance. Live provider accounts, sandboxes, credentials, approvals, and marketplace distribution SHALL NOT be delivery prerequisites. Reports SHALL distinguish verified mocked contracts from untested live providers and external distribution.

#### Scenario: Create and update a private extension

- **WHEN** a new user follows the generated guide in a clean Docker environment
- **THEN** the user can author, package, install, configure, test, update, and remove an example without editing Titan core or rerunning whole-product qualification

#### Scenario: Simulation mistaken for live delivery

- **WHEN** documented provider mocks pass through installed SDK clients without live credentials or provider approval
- **THEN** the report records contract acceptance, labels live use as untested, and does not require external accounts to deliver the adapters

#### Scenario: Provider mock disagrees with pinned contract

- **WHEN** a mock accepts a malformed request or emits a response that conflicts with the pinned provider schema or SDK contract
- **THEN** acceptance fails and retains the mismatched field and contract version without generating a passing guide

#### Scenario: Provider test attempts an external connection

- **WHEN** an installed provider SDK tries to contact a real provider during the mocked journey
- **THEN** the isolated test network refuses the connection and the required journey fails instead of reaching an external service
