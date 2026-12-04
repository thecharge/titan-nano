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

Executable plugins SHALL run in a restricted execution environment inside the Titan server with bounded resources, checked network access, and scoped credentials. They SHALL have no core database-owner access, host socket, unrestricted repository mount, or authority to issue passing Titan verdicts. Declarative skills, personas, workflows, and knowledge additions SHALL use their existing catalog checks. External content SHALL remain untrusted input subject to ingestion and arbitration gates.

#### Scenario: Scoped provider event

- **WHEN** a plugin submits a checked provider event within its workspace grant
- **THEN** Titan retains provenance and a proposed lifecycle action and applies current permissions before committing it

#### Scenario: Authority or isolation escape

- **WHEN** a plugin requests another workspace secret, protected core state, or an acceptance override
- **THEN** Titan denies the request, retains the refusal, and leaves core decisions unchanged

### Requirement: Independent extension lifecycle and updates

Titan SHALL expose discover, import, install, configure, check, enable, disable, update, roll back, export, and remove operations for extensions. Updates SHALL verify trusted artifacts, compatibility, dependencies, permissions, migrations, and health before activation. Plugin update policy SHALL be separate from core self-upgrade policy. Plugin activation SHALL use the built-in lifecycle and reject undeclared privileges. It SHALL add no worker or controller service or container. Permission increases require explicit approval; waiting operations retain their pinned revision or enter a visible migration state.

#### Scenario: Compatible plugin update during work

- **WHEN** an approved plugin update arrives while turns use its earlier revision
- **THEN** Titan stages and checks the update, drains or preserves pinned work, and activates only that plugin with retained history

#### Scenario: Failed activation or new privilege

- **WHEN** an update fails health checks or requests a new credential scope
- **THEN** Titan preserves the active compatible revision and requires repair or explicit scope approval without silently widening authority

### Requirement: Durable provider events and external effects

Provider ingress SHALL verify provider-specific authenticity, installation identity, workspace mapping, event type, size, and replay conditions before trusted processing. Titan SHALL persist accepted events before acknowledgement and reconcile duplicates, gaps, reordering, rate limits, retries, and uncertain external effects. Source identifiers and revisions SHALL prevent synchronization loops and foreign identity impersonation. External writes require grants and recorded approval policy.

#### Scenario: Duplicate delivery after restart

- **WHEN** a provider retries a retained event after the plugin restarts inside Titan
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

### Requirement: Scripts and MCP servers as components

Titan SHALL treat scripts, API adapters, and external MCP servers as versioned components of its one service. It SHALL expose authoring, discovery, configuration, route contracts, grants, limits, health, and history through API, MCP, SDK, and dashboard. Draft saving SHALL cause no external connection or execution. Missing script tools SHALL NOT prevent draft authoring. Routing SHALL check current grants, protocol compatibility, names, credentials, input and output contracts, and component revision. Titan SHALL NOT forward its client tokens to upstream servers. MCP routing SHALL include declared tools, resources, prompts, and change notifications under the checked protocol version. Streams SHALL expose scoped progress, errors, cancellation, and replay with bounded resource use.

#### Scenario: Save each component type

- **WHEN** a user authors an API adapter, script, or HTTP or local MCP connection
- **THEN** every client surface saves and reads the same scoped revision without starting a process or contacting a server

#### Scenario: Configure a component from the dashboard

- **WHEN** a user opens a component configuration page
- **THEN** named controls expose its settings, limits, grants, health, history, and connection checks under the same API and MCP rules

#### Scenario: Route a permitted component operation

- **WHEN** a caller invokes a checked route on an active component
- **THEN** Titan checks its pinned contract and current grants, routes the call once, and records scoped progress and its outcome

#### Scenario: Refuse unsafe component routing

- **WHEN** a route has stale discovery, revoked grants, invalid contracts, a name collision, or an unavailable connection
- **THEN** Titan refuses dispatch, shows the cause through each client surface, and preserves private settings and unrelated work

### Requirement: Complete component journeys and generated guides

Delivery SHALL include passing end-to-end journeys for each component type through API, MCP, installed SDK, streams, and dashboard. Each journey SHALL cover authoring, settings, discovery, invocation, failures, cancellation, restart, update, rollback, and removal. Tests SHALL generate plain-language guides with checked examples, diagrams, and dashboard screenshots. Failed or missing paths SHALL block passing guides and complete integration acceptance.

#### Scenario: Use each bundled component from a clean installation

- **WHEN** a new user follows the checked guide for a script, API adapter, or external MCP server
- **THEN** the user can configure, discover, invoke, inspect, update, and remove it through Titan without editing core code

#### Scenario: Reject partial component evidence

- **WHEN** authoring passes but routing, a client surface, failure recovery, or required documentation remains untested
- **THEN** the component remains unqualified and Titan does not report complete integration delivery

### Requirement: Component work continuity

Titan SHALL retain accepted component work, pinned revisions, request keys, attempts, ownership, deadlines, progress, and outcomes in PostgreSQL before acknowledging acceptance. Restart recovery SHALL check saved state and current grants before dispatch. Lost replies SHALL NOT create duplicate accepted work. Unknown external outcomes SHALL remain visible until checked. Titan SHALL NOT claim exactly-once external effects without a checked upstream guarantee. Reconnected streams SHALL replay permitted saved events or report a retention gap and require a fresh state read.

#### Scenario: Restart after accepted work

- **WHEN** Titan stops after acknowledging a component job but before completing it
- **THEN** restart retains the job and checks ownership, grants, deadlines, and possible external effects before continuing

#### Scenario: Lose a reply after an external write

- **WHEN** an upstream server applies a write but Titan loses its reply
- **THEN** Titan records an unknown outcome and checks an upstream receipt or requests recovery without blindly repeating the write

#### Scenario: Repeat an accepted request

- **WHEN** a caller retries the same component request key after losing Titan's reply
- **THEN** Titan returns the saved job or outcome and rejects changed input under that key without creating another dispatch

#### Scenario: Recover a disconnected stream

- **WHEN** a client reconnects after Titan restarts with a saved event cursor
- **THEN** Titan checks current access and replays retained events or reports the gap without inventing missing progress

#### Scenario: Lose database access before acceptance

- **WHEN** PostgreSQL cannot commit a new component job
- **THEN** Titan refuses acceptance and external dispatch rather than keeping acknowledged work only in memory

### Requirement: Bounded component fault recovery

Titan SHALL isolate component failures with per-component limits for queues, active calls, output, memory, deadlines, and retry attempts. Retry delays SHALL increase within a declared bound and include random variation. Permanent errors SHALL NOT retry. Repeated connection failures SHALL pause new dispatch until a bounded recovery check passes. Cancellation, revoked access, and expired ownership SHALL prevent new effects and stale result acceptance. Recovery state, controls, and OpenTelemetry signals SHALL be available through API, MCP, SDK, streams, and dashboard. Failure tests SHALL generate recovery guides and block complete acceptance when required recovery remains untested.

#### Scenario: Keep unrelated work moving

- **WHEN** an API adapter times out repeatedly, a local MCP process exits, or a script exceeds its output limit
- **THEN** Titan bounds affected work, reports its cause, and permits unrelated authorized components to continue within their own limits

#### Scenario: Stop retries and stale results

- **WHEN** a job is cancelled, its access is revoked, its ownership expires, or its retry budget ends
- **THEN** Titan blocks further dispatch and rejects stale completion while retaining any uncertain external outcome for inspection

#### Scenario: Inspect and verify recovery

- **WHEN** installed clients and dashboard tests interrupt each component type during admission, dispatch, external effects, and result saving
- **THEN** every surface shows matching recovery state and checked controls, and passing cases generate the recovery guide with proof limits
