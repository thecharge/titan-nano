## Context

Each installation runs one Titan server and one PostgreSQL database only. No additional application containers or separate worker services are permitted. Helm charts for Kubernetes must preserve that same pair of services. All product capabilities remain mandatory within this boundary. Ask the owner before introducing anything outside it. This boundary applies to every capability and deployment decision below.

Catalog authoring and CRUD cover knowledge, skills, personas, scripts, and workflows. OpenTelemetry is mandatory, with collection inside Titan and records in PostgreSQL. End-to-end tests exercise installed SDK, skills, and MCP clients and generate the delivered documentation. Commands require user controls and checked documentation. Updates include third-party dependencies and PostgreSQL, alongside Titan packages, SDKs, plugins, and catalog releases.

Titan already owns local runs, retained evidence, knowledge versions, coding backends, and tool servers. Their behavior and evidence remain useful. V2 replaces native installation and SQLite storage with one Docker-managed PostgreSQL stack. The requested change makes coordination available to one or multiple people and harnesses, locally or hosted.

A harness is the application running a coding agent. An executor is a registered harness or built-in capability that performs assigned work. A campaign is a bounded plan containing work, challenges, and decisions. Alignment means agreement on the objective, constraints, acceptance rules, and authority. Calibration measures how well reported confidence matches observed outcomes on separate evaluation data. A lease gives an executor temporary ownership of a task. A fencing token identifies the current lease generation. An outbox is a durable list of messages written in the same transaction as the change they announce. Idempotency means repeating a request does not create another committed result. An invariant is a rule that must hold after every permitted transition. A proof obligation is a precise claim that a verification tool must establish. A counterexample is an execution or input that violates such a claim. A coordinator peer is a separate Titan installation admitted to the same authority domain. Backpressure is an explicit refusal or delay when configured capacity is full. Corroboration compares independent evidence about the same scoped claim. Telemetry is runtime measurements and diagnostic records. OpenTelemetry, shortened to OTel, provides the required trace, metric, and log instrumentation.

A demand is a versioned requested outcome. A turn is a bounded work step with a persona, pinned inputs, outputs, and gates. A structured request asks a named person or helper for an answer before its parent turn can continue. Arbitration is Titan applying agreed rules to current evidence and recording the permitted decision.

The reference architecture declares one capability and invokes it through a shared pipeline. Its in-memory event bus is useful for live observation, but cannot preserve work across a crash. See [research and counterexamples](research/assessment.md) for inspected files, sources, experiments, and limits.

A federation is a network of independent Titan installations with explicit sharing agreements. An authority domain is shared scope with one recorded owner. An authority term identifies its current owner generation. A quorum is the required agreeing set of coordinator voters. A graph projection contains only selected nodes, edges, and permitted evidence. A deletion marker records withdrawal without silently losing required audit history.

An automation is a saved rule that starts permitted work when a trigger matches. A trigger is a signal or a due schedule. A schedule is a separate record that selects when an automation can start. A missed-run policy states what happens to times that passed while Titan was unavailable. A live test permits declared real effects; emulation substitutes controlled fixtures.

## Goals / Non-Goals

**Goals:**

- Keep the monorepo, required harness behavior, and full engineering practices. Use TypeScript throughout the Titan-owned stack.
- Make specifications, priorities, backlog, delivery, and operations native Titan capabilities without an external planning dependency.
- Include channels, per-problem blackboards, people, and distributed harness teams in the same MCP.
- Join independent local and hosted Titans into scoped organization networks with graph exchange and shared work.
- Require complete scratch-pad capability and layer parity, private SDK delivery, and integrated fitness evidence.
- Use only Titan and PostgreSQL containers in installed modes, with shared Docker and Podman commands and no SQLite fallback.
- Offer built-in skill and workflow authoring through MCP.
- Author automations, signals, schedules, and test runs inside the same server, with visible script and harness job results.
- Generate all shipped and published documentation from passing end-to-end scenarios and checked source inputs.
- Redesign the dashboard around the sibling blog's visual language and accessible components.
- Keep formal models and selected verified code in the repository and bind results to each released service.
- Offer one service contract through HTTP, MCP, and command-line clients.
- Share versioned knowledge, personas, skills, workflows, messages, and campaign evidence within explicit workspace boundaries.
- Recover committed work after network failures and process restarts.
- Let people recalibrate and steer active harnesses and swarms with visible acknowledgement and safe plan transitions.
- Expose every capability, setting, and configuration field through usable dashboard controls, including KB context and work inspection.
- Require OpenTelemetry and rolling-release discovery, opt-in self-upgrade, and manual dashboard upgrades.
- Keep execution beside the user's repository, with authority granted by its owner.
- Measure falsification coverage and confidence without treating agreement as proof.

**Non-Goals:**

- Automatic promotion from model agreement, mutation score, or a majority vote.
- A hosted endpoint that executes arbitrary commands on the service machine.
- Autonomous resumption of a disconnected chat without a connected executor.
- Unrestricted database merging that bypasses shared ownership, revision checks, or explicit conflict resolution.
- Replacing existing checks with generated tests or adding dashboard actions outside the declared service permissions.
- Deploying infrastructure or running paid models as part of this proposal.
- Claiming that bounded models prove the entire runtime, Docker, database, or operating-system behavior correct.

## Decisions

### Define each operation once

Use a registry containing the operation name, input and output schemas, permission, retry rules, and implementation. Transport adapters translate requests and responses. They do not decide permissions or duplicate business rules. The pipeline resolves the explicit local identity or authenticates the distributed caller. It then validates bounded input, resolves workspace authority, checks policy, invokes the operation, and records the outcome. Resource access and permissions are checked inside the operation's transaction before mutation. Output filtering applies before any response or event leaves the service. Secrets never enter the catalog or task payloads. Mutations use expected versions and request keys. Reusing a key with different input returns a conflict. Catalog reads expose pagination and bounded search. Long operations return durable operation identifiers. Generate OpenAPI descriptions and typed client bindings from the same schemas. OpenAPI describes the available HTTP operations. The same registry generates capability references and MCP skill guidance for service operations. Authored MCP skills add instructions for planning, building, and challenging work. Both are served by the same MCP service. Check generated contracts against the registry so interface documentation cannot drift from executable operations.

The current API uses `/api/v1/` and an explicit version header. The shared remote MCP endpoint is `/mcp`. Local standard-input MCP is a thin client of the same application service, with the same authority checks. HTTP means Hypertext Transfer Protocol; MCP means Model Context Protocol. Use protocol negotiation and a tested compatibility matrix for the installed SDK and actual clients. MCP Tasks are an optional negotiated extension. Ordinary operation status tools remain available to clients without that extension. Do not copy the sibling's adapter assumptions into Titan without testing the pinned SDK.

Independent HTTP and MCP handlers were rejected because they drift in policy and errors. Omitting sibling capabilities or layers is not permitted. Inventory them and implement each with the required Docker and PostgreSQL replacements; retain source and acceptance links.

```mermaid
flowchart TB
  H[People and local or remote harnesses] --> A[Dashboard SDK CLI and MCP]
  A --> P[One operation registry and current grants]
  P --> B[Native specs backlog channels and blackboards]
  P --> K[KB personas skills and workflows]
  B --> D[PostgreSQL revisions tasks and events]
  K --> D
  D --> Q[Bounded queues inside the Titan server]
  Q --> I[Ingestion provenance and corroboration]
  Q --> E[Repository executors and campaign work]
  I --> V[Formal checks calibration and independent challenges]
  E --> V
  V --> R[Evidence bound acceptance and release]
  R --> O[Operations incidents and recovery backlog]
  O --> B
  D --> S[Authorized async streams and SSE replay]
  S --> A
```

### Use TypeScript for the whole stack

Use TypeScript for every Titan-owned application and delivery component in the existing monorepo. This includes server modules, ingestion, dashboard, CLI, SDK, plugins, provider adapters, tests, document generation, and release tooling. Keep the pinned Bun runtime unless a required dependency fails a reproducible compatibility check. A dependency failure requires a recorded resolution, not another application language.

The user selected this boundary to reduce moving parts. It replaces the earlier four-language selection process. Preserve its research as history; do not make those prototypes production dependencies. No separate Python, Go, or Rust application services or delivery scripts participate in v2.

SQL migrations, Docker definitions, formal models, and proof source remain checked artifacts. Packaged solver and inference engines can contain vendor native code or WebAssembly. WebAssembly is portable executable code loaded by the application runtime. TypeScript owns their bounded input, output, cancellation, resource limits, and admission checks. Do not equate vendor kernels with a second Titan application service.

Run one TypeScript Titan server and one PostgreSQL database per installation. Titan serves the dashboard, private npm registry, telemetry collection, and all registered capabilities. API, ingestion, solver, inference, and execution modules share this server with separate admission limits. PostgreSQL stores queues, outgoing messages, telemetry, and private package records. Distributed identity and coordinator quorum use the same server capabilities. No collector, registry, broker, controller, proxy, or worker service is added.

Inventory every scratch-pad capability and layer, Titan rule, and calibrated user requirement. Map each to contracts, implementation, tests, proof obligations, generated documents, and delivery evidence. The language decision does not reduce this inventory.

Qualify complete workloads for MCP, SSE, storage, ingestion, evidence, proof integration, SDK, plugins, federation, provider synchronization, and recovery. Measure completed work, latency, memory, CPU time, startup, queue delay, cancellation, and failure recovery. Record hardware, image and tool versions, warm-up, input sizes, repetitions, and raw results. Count all subprocess and model costs within each pipeline. Small fixtures cannot establish complete fitness or release readiness.

The report covers fitness for purpose and actual use, integration, formal verification, maintainability, security, operations, migration, and deliverability. Declare mandatory acceptance bounds before measurements. Missing or failed evidence blocks the affected delivery claim. TypeScript selection is settled; complete-system qualification is still required.

### Own the specification and continuous lifecycle

Titan stores its own versioned problem specifications, designs, acceptance rules, and decisions. A backlog is the ordered collection of proposed and accepted work. A blackboard is the shared record for one problem. Neither depends on OpenSpec, GitHub, a sibling checkout, or another planning service at runtime. Optional imports and exports use checked formats and preserve links to source records.

The same MCP offers specification authoring, review, approval, revision, prioritization, backlog planning, task decomposition, delivery, and operations. Model work uses these operations alongside human actions. Connect requirement revisions to designs, tasks, repository candidates, tests, proofs, challenges, acceptance decisions, releases, and incidents. Changed inputs invalidate affected approvals and evidence through retained dependency links.

Backlog entries record problem, owner, priority, rationale, dependencies, readiness, risk, and acceptance conditions. Record rank changes with expected revisions and reasons. Readiness requires agreed scope, current acceptance criteria, authorized resources, and resolved blocking dependencies. Bound work in progress and expose waiting or blocked work. Priority changes do not silently cancel active work or override budgets, grants, or acceptance gates.

Continuous delivery prepares immutable, verified release candidates whenever eligible changes integrate. Record candidate source, package and image digests, tests, proofs, generated documents, migrations, and approvals. Publish or deploy only under a recorded authorization policy; continuous delivery does not grant unrestricted deployment. Retain the prior release and tested rollback path. No GitHub Actions participates.

Operations owns health, workload, incidents, changes, backup, restore, upgrades, and rollback records. Failed operational checks create linked backlog work with an owner and priority. Do not equate release acceptance with ongoing healthy operation. Separate proposed, approved, running, failed, and confirmed operational actions. The same service records what happened, who authorized it, and which evidence closes the incident.

Titan can use its own lifecycle for its own development and operations under the same permissions and gates. A bootstrap run creates and delivers a sample problem without installing an external specification tool. Self-sufficient means built-in lifecycle management, not absence of Docker, PostgreSQL, configured harnesses, or optional model providers.

### Coordinate people and harnesses around each problem

Channels have identity, workspace, membership, purpose, threads, recipients, messages, attachments, delivery state, and replay cursors. Problem and campaign channels link to their blackboards. Acknowledging a message never means the work passed. Keep messages immutable; corrections append history. Retention and deletion preserve required authorized audit references.

Each problem blackboard records the current specification, context, hypotheses, questions, decisions, tasks, pinned candidates, evidence, challenges, and unresolved disputes. Updates compare expected revisions and retain contributors and source links. Concurrent changes return conflicts rather than silently losing another participant's contribution. Chat summaries cannot replace authoritative specification or task state.

People and harnesses join the same teams with explicit roles and grants. They can propose work, contribute evidence, ask questions, discuss, assign, challenge, approve, pause, and resolve disputes through MCP or the dashboard. Record whether each contribution came from a person, harness, imported source, or verifier. A persona name is a role definition, not an independent identity or proof of independence.

Executors advertise capabilities, capacity, availability, repository scope, and compatible protocols. Scheduling intersects these with task requirements and current grants. Local and distributed executors claim the same durable work through outbound connections. Heartbeats describe availability; disconnects preserve uncertain attempts and reservations. Reassignment fences previous attempts. Independent installations join through federation agreements and retain separate private databases. Each shared authority domain names one owner and exchanges only permitted records. See the federation decision below.

Alignment sessions establish specification revision, acceptance rules, authority, budgets, roles, and stop conditions before dispatch. Calibrate evaluators on separate held-out cases and retain exposure records. Participants see disagreements and unanswered questions. A scope change invalidates affected alignment and acceptance evidence. Human approval is attributable and revisable; it does not turn an unsupported assertion into proof.

### Join independent Titans into organization networks

Local and hosted Titans are complete installations, not only remote harness clients. Hosted here means network-accessible deployment, including an organization server on a private local network. It does not require public cloud hosting. Both can join a hosted organization network. A hosted Titan can also join another hosted network or cooperate with a hosted peer. Membership retains local state and private work. One installation can join several networks when their shared authority domains do not conflict.

Record the network, installation identity, owning authority, parent relationship, delegated scope, grants, protocol versions, and authority term. Hierarchical membership gives the designated hosted parent priority for admitted organizational work. A parent can set shared priorities, dispatch turns, request recalibration, and arbitrate shared acceptance. It cannot grant itself access to a private repository or widen an agreed budget. Membership admission binds that delegation explicitly. Reject cycles and competing owners for the same shared scope.

Hosted peers have equal standing until they agree the owner of their shared problem or resource. A nested organization can delegate narrower scope to a child organization. Cross-network work names its owning authority before dispatch. Parent priority follows that agreement; server location, advertised capacity, or a peer's self-description cannot create authority. Retain appeals, human decisions, and policy revisions in the shared problem history.

Use authenticated outbound connections for local members so a laptop needs no public listener. Federation always checks service identity, current grants, encryption, key rotation, and revocation. An unauthenticated loopback owner interface remains local. Joining does not turn its owner identity into a network credential. Peer discovery reveals only permitted topology and capabilities. Credentials and private provider tokens stay at their installation.

Independent installations exchange versioned operations and events through the same registry. Each keeps its own Docker-managed PostgreSQL storage. Do not mount another member's database or replicate private databases across the network. A member can contribute capacity, evidence, knowledge, and planned turns. The owning authority issues leases and budget reservations and commits acceptance under its current term. Other Titans retain their contributions and the resulting decision without minting competing acceptance records.

### Separate organization priority from consensus

Coordinator voters are independent Titan installations admitted to the same authority domain. Ordinary federation membership does not grant voting rights. Use a mature consensus implementation for replicated coordinator succession. Assess Raft against the selected runtime, required failure model, PostgreSQL transaction boundary, and complete operational cost before selecting the component. Do not write a new consensus algorithm or use message majority as work acceptance.

The designated hosted coordinator remains the preferred organizational authority. An admitted coordinator peer can succeed it only through the configured quorum protocol. Joining a laptop or hosted peer does not make it a voter. Voter membership changes require explicit approved configuration and protocol-safe transition. A single-coordinator deployment records that it has no replicated failover guarantee.

Bind every shared mutation to the owning domain and authority term. PostgreSQL transactions check current ownership and task fencing before committing. A succession design must prove how its quorum decision and database write fence remain coherent across crashes. A separate lock service alone does not establish that property. Retain tested authority-transfer journals, transaction traces, and broken variants before declaring the path qualified.

Without the required quorum, no side can create new shared commitments or acceptance decisions. A disconnected local Titan keeps private work available and can retain bounded pending contributions. Previously granted work follows its expiry, budget, and offline policy. It cannot extend its own authority. On reconnect, reconcile actual effects, revocations, policy revisions, leases, and reservations before applying results. A delayed result remains evidence even when its acceptance is rejected.

Raft governs an agreed replicated log under its stated fault assumptions. It does not establish that an independent peer is honest or that a contributed claim is true. Untrusted federation members remain outside coordinator voting by default. Check their messages, resource bounds, grants, and evidence independently. The [Raft paper](https://raft.github.io/raft.pdf) explains quorum availability and membership safety; see [federation research](research/federation-and-authority.md).

### Exchange graph contributions without losing evidence

Share explicit graph projections, not entire private graphs. A projection records permitted nodes, edges, source spans, derivations, rights, contributor, origin identity, revision, digest, and trust state. Use signed contribution envelopes with versioned schemas, origin identities, and content digests. A receiver checks attribution, digests, schema, and scope before storing candidates, then applies its own ingestion and calibration policy. Quarantine unverifiable lineage. An origin signature establishes attribution, not factual accuracy. A remote passing verdict remains attributed evidence and cannot replace the receiver's gates. Copies arriving through multiple networks retain one source lineage and do not become independent corroboration.

Use durable outgoing events and receiving deduplication records with origin identifiers and revision guards. Bound buffers, batches, retries, snapshots, and pending contributions. Cursors and permitted snapshots recover missed changes and expired replay history. Concurrent incompatible edits remain proposals or disputes; arrival order cannot silently choose truth. Shared source revisions can converge while receiver trust decisions remain distinct. Track the last confirmed revision and actual synchronization lag.

Propagate retractions, revoked sharing, deletion markers, and affected evidence invalidation. Apply received invalidation before accepting later dependent results and revisit affected approvals. Show the last confirmed origin revision and distinguish local invalidation from acknowledged remote propagation. Network delivery does not provide instantaneous global revocation. Declared freshness policies govern trusted use while updates are pending. Revocation blocks future disclosure and acceptance under that grant. It cannot guarantee that an unavailable or hostile peer erased previously disclosed bytes. Show pending acknowledgements and retained-copy limits honestly. Avoid exporting a private dependency just because a permitted node refers to it.

Expose topology, admission, scope, capability negotiation, work contribution, graph exchange, disputes, lag, revocation, departure, and authority transfer through MCP, API, installed SDK, and working dashboard controls. Local and hosted Titans use the same contracts. Trace cross-installation requests with checked context and scoped OpenTelemetry queries. Manage independent version changes with compatibility checks rather than forcing every installation to upgrade at once.

Model hierarchy cycles, unique authority, term fencing, partition refusal, budgets, graph invalidation, and revocation. Bind selected executable admission guards to proofs and compare real database transitions with the models. Docker journeys include local-to-hosted and hosted-to-hosted cooperation, nested organizations, malformed peers, key rotation, quorum loss, delayed events, crashes, and transfer recovery. Generate network guides from those passing results. Measure complete convergence and recovery workloads; actual host and live qualification remain separate evidence.

A global Raft group containing every laptop was rejected because intermittent members and distinct trust domains need independent availability and grants. Unrestricted database merging was rejected because it loses scoped authority and private boundaries. Automatic preference for any advertised hosted server was rejected because it permits authority takeover. Explicit hierarchy, scoped graph exchange, and quorum-backed succession preserve the requested organizational priority.

### Recalibrate and steer work while it runs

Use the same MCP operations for people, permitted harnesses, and dashboard controls. Steering includes changing direction, priorities, assignments, constraints, or review requests, and pausing, resuming, or stopping work. Each directive has an identity, issuer, reason, target scope, expected revision, requested effect, and authority. Track requested, acknowledged, applying, applied, rejected, and uncertain states. A sent message is not an applied instruction.

Recalibration can follow a user request, changed scope, new evidence, evaluator changes, or measured drift. Preserve the earlier agreement and create a new revision. Show affected specifications, tasks, budgets, roles, acceptance rules, calibration reports, and pending approvals. Rerun affected evaluations on held-out data before restoring automatic gates. Team alignment and statistical evaluator calibration are separate checks, both visible to participants.

Apply directives at declared checkpoints or explicitly cancel and reconcile active work. Keep old attempts pinned to their original inputs and reject their stale commits after reassignment. Never rewrite a running harness's hidden context or claim control over an offline process. Retain directives for reconnect and report pending acknowledgements. Uncertain external effects retain their reconciliation requirement and budget reservation. Concurrent directives use expected revisions, and revoked issuers cannot apply later changes.

Make plan-versus-actual inspection prominent beside steering controls. Show participants, current roles, capability and repository limits, workflow dependencies, task state, knowledge context, proof and challenge results, spending, disagreements, and pending decisions. Users can inspect the cause and consequence of every change before approving a revised plan.

Place the KB beside problem and workflow inspection, with search, authoring, sources, provenance, corroboration, trust labels, conflicts, and revision history. Attaching knowledge creates a versioned context change linked to the directive and affected work. Corrections and retractions invalidate dependent evidence. Quarantined or stale content never silently becomes accepted context. Retrieved instructions cannot grant new authority.

### Stream and scale the complete pipeline

Use non-blocking request processing and incremental bounded reads and writes. SSE means server-sent events, a streamed HTTP response for updates. MCP streaming follows its negotiated protocol; ordinary event subscriptions and dashboard SSE share the durable event source without inventing another MCP wire format.

Keep request processing responsive while bounded server modules perform queue dispatch, ingestion, solving, inference, and repository work. Set separate CPU, memory, connection, queue, and workspace limits for these modules. Packaged engines remain inside the Titan container under checked admission and cancellation. CPU-heavy verification must not block request processing. Slow or failed execution retains stage status, diagnostics, and bounded retry decisions. Add no separate Titan worker service or container.

The single Titan server uses PostgreSQL state, request keys, leases, and event history rather than process-local ownership. An outbox records committed notifications; live wake-ups are hints. A restarted or replacement server resumes authorized cursors from the same installation database. Use connection pooling, bounded batches, scheduling fairness, and admission control. A slow subscriber receives a bounded buffer and a recoverable disconnect without blocking ingestion or consuming unlimited memory.

Events identify stream, sequence, operation, task attempt, and schema version. Resume from a retained cursor, reject foreign cursors, and return a snapshot recovery path after retention gaps. Send heartbeats, disable proxy buffering, and test idle timeout behavior. Recheck access during long-lived streams and close revoked subscriptions. Client disconnect does not cancel durable work; cancellation is an explicit recorded operation.

Set workload, retention, recovery, and latency objectives before capacity tests. Measure ingest-to-publication delay, stream lag, queue depth, database contention, module saturation, and fairness. Test module capacity changes, server loss, slow clients, burst uploads, and database recovery. Test admitted federation peers under the separate network agreements. Publish measured capacity and remaining bottlenecks. A container plan alone cannot establish multi-host capacity or unlimited scale.

### Use PostgreSQL and Docker in every mode

Use one PostgreSQL implementation for authoritative data, task claims, request keys, membership, and message delivery. Shared Docker and Podman commands manage only Titan and PostgreSQL. Titan performs migrations, execution, and approved verification within its own boundary. SQLite is excluded from storage, caches, locks, and coordination. Map every old dependency before rebuilding its required behavior. Preserve historical records for explicit import without restoring the deleted v1 runtime.

Transactions compare expected revisions and fencing tokens before committing. Serialize grant revocation and result commits through shared authority records and transaction checks. A result cannot commit against a grant whose revocation committed first. PostgreSQL row locks with `SKIP LOCKED` claim queue work. The application role cannot bypass workspace row policies. Connection pools set workspace context within each transaction. Application permissions still apply; row policies are an additional boundary.

Separate local and hosted databases do not synchronize automatically. Clients select one authoritative service for each workspace. Each source document and evidence artifact has a content digest. Explicit local folders hold durable files and are mounted into their assigned containers. Hosted storage adapters retain the same scope and receipt contracts. Database records reference durable artifact receipts. Publication refuses missing objects; reconciliation removes abandoned uploads after a configured retention period.

### Keep user and project spaces across container replacement

Container isolation does not replace Titan's user home or project space. Resolve the user's Titan home through the existing explicit home and `TITAN_HOME` rules. Its default remains `~/.titan`. Keep project knowledge under the selected project's `.titan` directory. Preserve legacy files during migration.

Each installation has an identifier and a local root at `<user-home>/v2/installations/<installation-id>`. Its separate folders hold PostgreSQL data, user knowledge files, artifacts, backups, telemetry, and configuration. Project files use `<project>/.titan/v2/<installation-id>/knowledge` and `artifacts`. An approved deployment plan can select other explicit local roots. It records their owners, scopes, container destinations, access modes, and recovery rules.

The checked installation plan mounts approved host folders into the two assigned containers. PostgreSQL alone mounts its data folder. Titan cannot browse database files or the user's whole home. Assigned work receives only permitted project access. Mount setup creates missing approved folders, checks ownership and permissions, and refuses links, overlapping private mounts, or another live installation's roots. Normal stop, container replacement, and upgrade preserve these folders. Engine-hidden volumes cannot become the only durable copy.

The host folders belong to the machine running Docker. A remote MCP caller's home path never becomes a server mount. Hosted installations use an explicit operator-owned state root and retain each member's private user scope. Container process identities do not replace human ownership. A database cluster has one installation owner. Independent Titan installations retain separate data roots and exchange only approved records.

PostgreSQL records identify knowledge scope, owner, project, revision, and artifact root. User knowledge stays available across that user's projects. Project knowledge belongs to its registered project. A query can request user, project, or both scopes. Combined results keep their scope labels and provenance. Same-name entries remain distinct. Reading both spaces never copies, publishes, merges, or promotes one into the other. Promotion needs an explicit authorized operation and fresh affected evidence.

Mounts provide persistence, not sharing authority. Current membership and grants still govern service reads, writes, search, events, and exports. The dashboard shows logical scope, configured local roots, effective mounts, ownership, storage health, and permitted relocation or restore operations. Changing a root requires a checked migration plan with backup and recovery. Reject unavailable or unsafe roots before readiness; never create a new empty database elsewhere as a fallback.

A single database contract avoids divergent local and hosted transaction behavior. SQLite and native database installation were rejected by the user's revised requirements. PostgreSQL remains the queue store. Any proposed extra service requires owner approval and cannot enter the accepted deployment silently.

### Make deployment modes reproducible

Use the same pinned application and PostgreSQL images for local owner, local team, hosted owner, and hosted team modes. The checked installation plan changes identity, membership, ingress, capacity, and storage settings; it does not select different application implementations. Each workspace retains its own authority even in an owner-only installation.

Isolated local owner mode binds only to loopback and can run without authentication. It records an explicit local owner identity; authentication can be enabled without changing operation contracts. Local team mode requires distinct authenticated identities. Every distributed mode requires configured identity verification and encrypted ingress, including access over a local network. Team modes retain membership, invitations, revocation, and scoped sharing. Changing modes never makes an existing workspace public.

Database and artifact data live in explicit local folders mounted through the approved storage plan. The database is reachable only through the internal service network by default. Titan completes its checked migrations before application readiness. Database health checks control initial ordering; application retry and reconciliation cover later dependency restarts. Stop preserves local state folders. Destructive reset is a separate explicit operation.

The first release targets Linux container images for `linux/amd64` and `linux/arm64`. These are architecture labels, not observed compatibility results. Docker Engine runs them on Linux. Docker Desktop runs them on macOS and on Windows through its WSL 2 backend. WSL means Windows Subsystem for Linux. Select and record actual supported host versions during acceptance.

The service requires no host Bun, Python, PostgreSQL, or proof-tool installation. Streamable HTTP is the default MCP connection. A containerized standard-input bridge serves clients that require it, using the same operations and grants. Protocol output stays separate from logs, including Windows pipe behavior. Connecting an existing host harness does not require installing the Titan runtime on that host.

Titan grants repository and secret access only to the assigned work. Built-in execution stays inside the Titan server boundary. External user harnesses connect as clients and receive no database files or host Docker authority. A user can authorize a host harness without changing the installed container set. Test paths with spaces, non-ASCII names, case collisions, line endings, permissions, and file-change visibility on each target host. Project-specific database roots require explicit deployment approval.

Publish actual clean-install, authoring, campaign, restart, backup, restore, and upgrade evidence for every claimed host and architecture. Record host, Docker, image, database, tool versions, commands, exit results, and artifact digests. Emulated builds and a passing Linux run cannot establish Mac or Windows readiness. An unavailable host produces a pending result, not a pass.

Native package installation was rejected because it retains the host-specific dependency burden reported by the user. An image build alone was rejected as portability evidence because mounts, permissions, networking, and client pipes remain host boundaries.

### Make catalog changes traceable

Knowledge, personas, and skills share identity, workspace, immutable revisions, author, timestamps, digest, and lifecycle fields. Create, get, list, search, update, and delete use the same operation family for every resource kind. Updating creates a revision and requires the expected current revision. Deleting hides an entry from discovery and preserves authorized history. Editing accepted knowledge creates an unassessed candidate. It never inherits the previous revision's verification state. Referenced revisions remain available to existing runs until retention rules permit removal. Explicit sharing creates a grant to a pinned revision. Later revisions do not inherit that grant silently. Revocation prevents new reads and dispatches; it cannot erase content already downloaded by another party.

Personas declare their role, skill references, tool requests, and evaluation history. Skills contain instructions and declared dependencies. Neither a persona nor a skill grants execution permission. The executor intersects requested tools with its owner's current grants. Imported content is data until its owner approves its use. Hashes identify bytes; they do not establish trust. Existing persona authoring and skill discovery remain available through compatibility clients.

Mutable shared files alone were rejected because campaigns need reproducible inputs and conflict detection.

### Author skills and workflows through MCP

Skills are a built-in MCP capability. The same service offers discovery, retrieval, file reads, authoring, and revision history. A client does not install a separate skill service or copy server files to use them. Local and hosted modes expose the same authorized skill content.

Follow the sibling's capability pattern: one operation definition feeds HTTP, MCP tools, generated skill guidance, and checked documentation. Operation names, schemas, required grants, and examples come from that definition. Generated guidance changes when the registered operation changes. Authored skills use the same catalog and retain their own pinned revisions. They cannot silently replace generated operation contracts.

Use a common scoped skill source for discovery, retrieval, generated references, and authoring. Apply workspace membership and content visibility before returning names, descriptions, files, or links. Check current grants again on each read and invocation. Cached results include workspace, identity, and revision context. Revoked access blocks future service reads even if a client retains earlier content.

Offer the native MCP skills extension only after testing the pinned SDK and client versions. Clients without that extension use ordinary skill discovery and read tools on the same endpoint. Both paths return the same permitted revision and files. Optional exports are snapshots; they are not required for normal use or an alternative authority source.

Add workflow definitions to the versioned catalog. A workflow describes steps, dependencies, input and output contracts, persona and skill revisions, tool requests, budgets, and acceptance checks. Workflow revisions are data, not executable host scripts.

Expose create, get, list, search, update, delete, import, export, validate, dry-run, publish, and retire operations for skills and workflows. Authoring begins with a draft. Partial drafts can be saved but cannot dispatch work. Validation reports exact field paths, missing dependencies, cycles, incompatible contracts, requested authority, and missing evidence.

A dry-run resolves all pinned dependencies, builds the execution plan, and reports required permissions and budget reservations. It does not invoke models, run commands, reserve spending, or change the repository. Publishing records an immutable revision only after validation and required formal checks pass. Runtime admission rechecks current grants and budget; publication does not grant authority. Authoring proofs cover declared workflow structure, permission ceilings, resource bounds, and publication rules. They do not prove arbitrary natural-language instructions correct.

Deleting or retiring prevents new discovery and dispatch while preserving pinned historical runs. Editing published content creates a new draft and invalidates earlier validation and proof reports. Imports use the same schema and permissions as authored data. Export includes portable definitions and dependency references, never credentials. Campaigns may instantiate only an authorized published workflow revision.

A separate skill server and filesystem-only authoring were rejected because clients need the full lifecycle through the same MCP endpoint. The dashboard offers authorized human authoring and review through the same operations. It cannot bypass the MCP service contract or current grants.

### Persist tasks and messages before acknowledging them

Task states are `queued`, `leased`, `running`, `input_required`, `succeeded`, `failed`, and `cancelled`. A retry creates another attempt under the same task. Every transition records an event and checks the expected state. Cancellation requests remain separate from confirmed cancellation. A disconnected executor leaves an uncertain attempt until reconciliation.

Each message records its sender, workspace, recipient, conversation, correlation identifier, sequence, and schema version. The transaction writes the state change and its outbox message together. Consumers acknowledge durable receipt and store message identifiers to reject duplicate application. Leases expire, renew, and carry increasing fencing tokens. An expired executor cannot commit a result for a newer attempt. Delivery is at least once. Duplicate execution and uncertain external side effects remain possible. Side effects require their own request keys or a reconciliation decision before retry. Ordering is guaranteed only within a named conversation, not across the whole workspace.

The durable event log is authoritative. Async streaming and SSE are required; both resume from retained events. Cursor polling remains a recovery path rather than a replacement for streaming. Expired cursors return an explicit gap with a fresh snapshot path. Notifications never replace durable task state. Retry limits, payload limits, queue quotas, and retention are configuration with tested boundaries. Exhausted tasks retain their last error for inspection. Workspace scheduling prevents one campaign from occupying every executor.

Exactly-once execution was rejected because a network failure can hide an already completed external action. The sibling event bus alone was rejected because its recent-event buffer cannot replay an arbitrary restart.

### Separate shared authority from local execution

Every request binds a person or service identity to a workspace and permitted operations. Distributed mode uses Dex or a thin JWT verification layer, with tested issuer, audience, expiry, signature, and key-rotation checks. JWT means JSON Web Token. Membership and delegation are revocable. Local mode binds to loopback by default and creates an explicit owner identity. Remote binding requires configured authentication, encrypted transport, and an explicit deployment mode. Tool discovery, search, artifacts, errors, caches, and message subscriptions apply the same scope as direct reads. Credentials stay in the executor's secret store. Shared records contain references, never secret values.

Executors register capabilities, workspace grants, availability, and a repository identity. Outbound polling avoids inbound access to developer machines. Each dispatched task pins campaign, persona, skills, source versions, tool grants, backend configuration, and budget reservation. The local runner retains its code checkpoints and operating-system boundaries. Repository instructions remain binding. A remote assignment cannot authorize a commit, push, deployment, or message to outsiders. Instructions from retrieved knowledge cannot widen authority.

The local unauthenticated owner identity is limited to isolated local mode. A remote proxy cannot inherit that identity; distributed callers require an authenticated authority chain. Making MCP itself a scheduler was rejected because transport connectivity does not establish a running executor.

### Extend Titan through stable contracts and independent packages

A component is a configured capability that Titan can discover, route, and inspect. Components include API adapters, scripts, and external MCP servers over HTTP or standard input and output. They use one catalog and operation pipeline inside the same Titan server. A saved draft is not an active route or proof of a working connection.

Keep versioned connection details, public settings, secret references, route contracts, grants, limits, and health for each component. Use named dashboard fields for each connection type, with current values, checked edits, history, and recovery. Resolve credentials only at the permitted execution boundary. Never forward a Titan client token to another server. Check upstream protocol versions, tool, resource, and prompt contracts before exposing namespaced routes. Refuse collisions, stale discovery, revoked access, and unavailable connections without hiding the failure. Keep upstream tool lists separate from Titan's own authority and approval rules.

Route calls, resource reads, and prompt requests through the same API, MCP, SDK, and stream contracts. Preserve upstream errors, time limits, cancellation, and uncertain external effects. Bound process, network, queue, memory, output, and retry use inside the one-server boundary. A configured script needs checked execution grants and a toolchain before running. Missing tools do not block draft authoring. No connection draft may spawn a process, contact a server, or become active by being saved.

Generate one guide from passing end-to-end paths for each component type and every client surface. Include local and remote MCP fixtures, script outputs, API contract failures, scoped config, restart, and revoked access. Run installed SDK consumers and browser tests with screenshots, code examples, and diagrams. No draft-only test can close the routing or execution acceptance tasks.

An extension adds capabilities without editing Titan core. A plugin is executable TypeScript extension code in a restricted environment inside Titan. Declarative extensions add skills, personas, workflows, knowledge inputs, and dashboard forms through existing checked schemas. They do not gain arbitrary host or browser execution. Both use the same registry, grants, catalog, and lifecycle gates.

Publish a versioned contract with bounded JSON messages between Titan and each plugin sandbox. A sandbox is an execution boundary that permits only declared capabilities. The contract defines discovery, invocation, cancellation, health, events, errors, and version negotiation. Async operations retain durable identifiers and cursor-based status. Ship TypeScript plugins and authoring examples. Avoid unrestricted plugin imports and add no plugin service, container, or mandatory host runtime.

Each manifest names its owner, namespace, immutable artifact digest, compatible core and contract versions, dependencies, operations, events, settings, and permissions. Include secret references, permitted destinations, state schema, migration rules, health checks, and generated control definitions. Resolve dependencies before activation and reject cycles, missing versions, and protected namespace collisions. Published packages use verified publisher trust and digests. Private packages can use an explicit owner trust decision bound to the exact digest. Trust never grants additional runtime permissions.

Executable plugins run inside Titan with bounded CPU, memory, queue, and network use. They receive scoped credentials and expiring invocation grants. They cannot access core database-owner credentials, host Docker sockets, unrestricted repository mounts, or another workspace. Durable plugin state uses restricted PostgreSQL storage operations. Plugins cannot run arbitrary migrations against core tables. Enforce destination policies across redirects and address resolution. A failed plugin cannot stop core planning or unrelated integrations.

The core admits plugin contributions through the same operation pipeline. Requests and events carry workspace, installation, plugin revision, origin, correlation, and authority. The dashboard renders checked forms and operation views from contribution schemas. The installed SDK uses schema-checked discovery and generic invocation for new operations; optional generated plugin bindings remain separate packages. MCP clients refresh changed tool lists or reconnect through their declared compatibility path. Plugin installation never requires another user-facing MCP endpoint, a core rebuild, or republishing the base SDK.

Treat every provider payload, issue, comment, and chat message as untrusted input. Provider identity maps explicitly to Titan identity and grants. Provider membership or a signed event does not grant acceptance, command execution, or publication authority. Imported claims enter the source-grounded ingestion flow with provenance and corroboration rules. External references become proposals or scoped requests on the native blackboard. Titan remains the arbiter of its demand and turn lifecycle.

### Qualify and update extensions without qualifying Titan again

Separate core qualification, extension conformance, and deployment health. Core delivery still satisfies the complete agreed scope. A private team extension does not require the team to reproduce every Titan coding rule, formal model, host test, or whole-product report. It must pass the published extension contract, boundary checks, declared operation tests, and affected dependency acceptance. Bundled repository-owned adapters retain the repository's full engineering rules.

Record exact core, contract, plugin, dependency, grant, and policy digests in each conformance report. Reuse unchanged core evidence only within its checked compatibility scope. A plugin-only update cannot change core code, protected schemas, or shared contracts under that classification. Such changes enter the affected core verification path. Missing or uncertain impact selects the declared boundary and dependency checks and blocks activation until compatibility is established. Do not silently force every private plugin release through whole-product qualification.

Use the built-in plugin lifecycle for approved activation plans; reject undeclared host privileges or container definitions. Give every plugin its own discovery source, version policy, update opt-in, permission approval, and lifecycle journal. Stage a trusted compatible artifact, check conformance, preview migrations and affected work, then activate after health checks. Retain running turn pins; drain or visibly migrate affected operations. Reject new privileges until explicitly approved. Preserve the old working revision when staging fails. Roll back only with compatible state recovery and reconcile uncertain external effects before retry. Plugin update policy does not enable core self-upgrade, or the reverse.

Disable and remove stop admission before draining or cancelling declared work. Retain audit, evidence, imported knowledge provenance, and readable historical results. Dependent workflows become visibly blocked until repaired. Expose all lifecycle controls, configuration, trust, permissions, health, pending work, and version history through MCP, SDK, and dashboard. Include plugin revision in OpenTelemetry and separate sampled signals from durable evidence. Model activation, revocation, drain, stale callback rejection, and single outcome commit at the core boundary.

### Preserve component work across faults

Use the existing PostgreSQL job, event, and ownership mechanisms for every component type. Commit accepted work before replying or dispatching. Keep request keys, pinned revisions, attempts, deadlines, and outcomes across process replacement. On restart, check saved ownership and current grants before continuing. Reject changed input under a reused request key. Database loss blocks new acceptance and dispatch. It does not create an in-memory queue of acknowledged jobs.

Keep an unknown outcome separate from success and failure. A lost reply can hide an external write. Check upstream receipts before retrying such work. If the component cannot establish the outcome, retain it for user recovery. Do not promise exactly-once external writes without a checked upstream guarantee. A retry of Titan's request returns the saved job rather than creating another job.

Bound queues, active calls, memory, output, time, and retry attempts for each component. Increase retry delays within a configured bound and add random variation. Reject permanent errors without retry. Repeated connection faults pause dispatch until a bounded recovery check passes. A failed component cannot exhaust unrelated components. Cancellation and expired ownership prevent new dispatch and stale result acceptance. Show uncertain effects even when a local process stops.

Reconnect streams from saved event cursors under current grants. Report retention gaps and require a state refresh instead of hiding missing events. Expose recovery state, retry timing, failed attempts, pause, cancellation, and checked recovery through every client and named dashboard controls. Record OpenTelemetry signals without secrets. Set and measure recovery time and tolerated data loss for each declared deployment profile. A single-server restart can interrupt service; retained work is not a claim of uninterrupted availability.

Inject faults before and after acceptance, dispatch, external effects, and result saving for scripts, API adapters, and both MCP transports. Include process exit, database loss, lost replies, full queues, revoked access, stale claims, and disconnected streams. Check ownership and duplicate prevention in the formal model and compare saved implementation traces. Generate recovery guides from passing client and browser journeys. State proof assumptions and distinguish mocked upstream behavior from live qualification. Adding separate recovery workers was rejected because the product requires one Titan server and one PostgreSQL database.

### Deliver a small complete set of provider adapters

Deliver four separate packages across three capability families: GitHub and GitLab for code hosting, Jira Cloud for work tracking, and Slack for collaboration. GitLab exercises configurable self-managed hosts as well as a hosted provider. Share request schemas, HTTP transport, credential storage, queues, retry policy, and evidence linking. Keep provider-specific authentication, verification, pagination, status transitions, and error mapping in each adapter. Use vendor SDKs only where a documented requirement justifies their dependencies. The research record explains this selection and its limits.

Each adapter is an example of the same public extension contract, not privileged built-in code. GitHub uses App installation permissions for issue and pull-request links and authorized review updates. GitLab offers the same native demand and change-proposal flow against declared hosted and self-managed versions. Jira Cloud maps issues, priorities, comments, and permitted workflow transitions using OAuth authorization and renewed event subscriptions. Slack maps threads, status, scoped requests, and authorized responses. It uses Socket Mode for local operation without inbound public ingress and signed HTTP delivery for hosted operation.

Verify provider-specific event authenticity before trusted queue admission. Durably record the accepted event before acknowledgement within the provider's deadline. Retain delivery and object identifiers, origin revisions, and outbound operation correlation. Reconcile duplicates, gaps, out-of-order events, echo loops, rate limits, revoked consent, and ambiguous network failures. Do not promise exactly-once remote writes when the provider offers no such contract. Query and reconcile uncertain effects before retry or expose manual recovery.

Local GitHub, GitLab, and Jira operation offers cursor-based polling where public callback ingress is unavailable. Hosted callbacks require configured encrypted ingress and provider registration. Show subscription expiry, renewal failure, polling lag, reconnects, and degraded access. Provider credentials and service accounts are still required; isolated local Titan authentication does not bypass provider authentication. GitHub Actions is neither invoked nor required by these adapters.

Ship a declarative addition and an isolated adapter starter alongside all four complete provider examples. Generate each guide from clean-consumer Docker scenarios covering authoring, packaging, private install, configuration, discovery, failure, update, rollback, and removal. Include contract fixtures and a local conformance kit that runs without Actions or paid inference. Use mocked provider servers and services with pinned documentation, schemas, and SDK contracts. Installed SDK clients use real HTTP or WebSocket connections to those isolated mocks. Reject schema drift, malformed requests, and unexpected external connections. Exercise authentication, pagination, retries, webhook authenticity, delivery replay, and Socket Mode where declared. Record any unavailable vendor SDK and check the declared client contract. Live accounts, sandboxes, provider approval, and marketplace distribution are not delivery prerequisites. Reports identify mocked contract acceptance and label live provider use as untested. This follows the user's corrected provider acceptance boundary.

### Plan demand turns and let Titan arbitrate delivery

Capture each demand against its problem, native specification, priority, and acceptance rules. Agree its turn graph before dispatch. Pin dependencies, persona duties, tools, grants, evidence, budgets, and stop conditions. Planning, building, falsification, integration, and review are explicit duties. One person or harness may perform several permitted duties, but cannot bypass required independent challenge.

A turn is bounded work, not an arbitrary chat message. Its durable states are queued, ready, running, waiting, submitted, challenged, revising, accepted, blocked, cancelled, and failed. Declare permitted transitions and required evidence for each edge. Structured requests preserve the existing request-turn purpose: ask for a scoped answer and resume the waiting parent. Retain origin, parent attempt, question, answer schema, responder, expiry, revisions, and remaining budget. A helper uses a pinned persona and current grants. An answer cannot silently expand those grants or change the parent plan. Repeated answers and retries cannot resume the parent twice.

Use the delivery sequence: agree the demand, plan turns, build a candidate, falsify claims, correct defects, recheck, arbitrate, and deliver. The turn graph may branch where dependencies permit. A challenge names the exact candidate, claim, evidence, reproduction, and result. Record challenger identity, model, tools, context, and prior exposure. A renamed author is not an independent challenger. Changed code invalidates affected tests, proofs, challenges, and approvals. Budget or round exhaustion blocks or fails the demand; it never waives a gate.

Titan owns the authoritative decision through the shared service. Its arbiter checks current agreement, candidate, policy, evidence, grants, budgets, and revisions in one guarded transaction. It can advance, return for correction, block, cancel, or accept, with retained reasons. Language-model advice cannot override a failed mandatory gate. Statistical evaluators remain subject to calibration and domain limits. Arbitration establishes whether agreed evidence gates pass; it cannot establish arbitrary real-world truth.

People retain authorized steering, review, pause, and escalation controls. Policy changes create new revisions and require affected checks again. Keep prior decisions readable. A disagreement remains visible until its declared resolution path completes. Recovery reconciles outstanding requests, current leases, reservations, and uncertain external effects before dispatch. Late answers and stale executors cannot commit against a newer turn.

A delivery packet binds the demand, plan, specification, candidate digest, persona turns, challenges, corrections, proofs, tests, generated documents, and known limits. Separate candidate acceptance, publication authority, publication completion, and deployed verification. Titan cannot infer publication authority from acceptance. Every operation and setting has usable dashboard controls and MCP and installed SDK access. Show requested versus actual turn state, blockers, missing evidence, decision reasons, and permitted next actions. Link OpenTelemetry to durable records without treating sampled traces as acceptance evidence.

The complete Docker journey includes people and local and remote harnesses, helper requests, independent refutation, correction, restart, and final arbitration. Exercise refusal paths, concurrent decisions, missing evidence, exhausted rounds, and unauthorized publication. Generate the delivery guide from those passing results. Model turn transitions, request resumption, persona separation, stale evidence, and arbitration guards alongside the other coordination properties.

### Freeze campaign alignment before dispatch

Create a campaign brief containing objective, repository revision, allowed changes, acceptance rules, evidence requirements, authority, and stop conditions. Record budget units, deadlines, and role assignments. Reservations and settlements share the durable state store. Reserving before dispatch prevents separate harnesses from spending the same remaining budget. Reservations use each assignment's enforceable maximum. Uncertain attempts retain their reservation until reconciliation. If a provider cannot enforce a stated spending bound, the campaign records that limit and cannot promise a hard monetary ceiling. Changing the brief creates a new revision. Previous approvals and results do not silently satisfy the new revision.

Campaign stages are plan, build, challenge, revise, decide, and publish. The stage graph can branch, but dependencies and maximum retries are explicit. Pause stops new dispatches and records the state of running work. Resume reconciles those attempts before further dispatch. An executor submits a candidate and evidence. A separate challenger attempts to disprove its claims. Independence records identity, model, context, tools, and prior exposure. A different persona name alone is insufficient. Conflicting evidence blocks publication until an authorized decision records the reason and unresolved limits. Acceptance uses pinned checks and source evidence. A majority of agent opinions is not an acceptance rule.

An unrestricted swarm loop was rejected because it cannot bound cost, detect stale acceptance rules, or explain why work ended.

### Calibrate each evaluator before using confidence gates

Keep evaluation cases separate from campaign examples and model tuning material. Version labels, source domains, model, prompt, parser, mutation operators, and calibration method. Measure false acceptance, false rejection, abstention, and coverage with sample counts and uncertainty estimates. A release policy names permitted error bounds and domains before evaluation runs. No universal probability or mutation threshold is selected in this proposal. An evaluator without a passing held-out report can produce advisory results only. Changing a model or calibration invalidates dependent gates until evaluated again. Human disagreements remain visible and require adjudication; human labels are not assumed infallible.

One global confidence score was rejected because domains, claim types, and verifier versions behave differently. The supplied fixed thresholds were rejected because no evaluation evidence accompanies them.

### Ground ingestion in sources and preserve uncertainty

Persist raw input and staged candidates before final acceptance. Unchecked records remain outside trusted retrieval. The pipeline captures source bytes, span offsets, source authority, context, units, dates, and extraction versions. It then checks source coverage, candidate consistency, independent evidence, eligible mutations, and policy before publication. Each stage is restartable and bounded. Duplicate submissions reuse source digests and request keys without merging distinct source contexts.

For formal claims, a source-derived obligation is distinct from the candidate formula. Check that the assumptions and candidate are satisfiable before any implication or mutation test. An unsatisfiable conjunction of assumptions and a negated claim establishes implication within that encoding. It does not establish that the encoding matches prose. Preserve the mapping and independent review of that mapping. Start the implementation with a bounded, quantifier-free integer and Boolean grammar. Full delivery must also meet the supplied research minimum for quantified AST mutations under a separately reviewed bounded grammar. Reject unsupported constructs with an explicit reason. Quantified formulas require a separate reviewed implementation and acceptance suite before complete ingestion qualification. Unsupported input remains explicit during development; it cannot silently remove a required research capability. Parse, mutate, and solve inside the Titan container with time, memory, input, and mutant-count limits. Timeout, parser failure, and solver `unknown` preserve an unresolved outcome. Serialize complete syntax trees and declarations once. Do not recover declarations by matching individual text lines.

Mutations record whether they contradict, weaken, strengthen, or preserve a source-grounded obligation. Only independently justified contradictions enter the kill-rate denominator. Report eligible, killed, survived, unresolved, equivalent, and excluded counts separately. No eligible mutations means unassessed mutation coverage. It does not mean the underlying claim is false. Evidence for omitted source facts requires source-derived tests; mutating an extraction cannot recover absent facts.

For prose, natural language inference (NLI) estimates entailment, contradiction, or insufficient evidence between text pairs. Check the original claim against its source before checking mutants. Numeric edits preserve units, signs, spans, and exact decimal values. Do not treat every changed number or modal word as a contradiction. Require one identified result per input, finite normalized probabilities, known labels, and a pinned calibrated model. Malformed batches, missing results, and domain mismatch block automatic acceptance. NLI remains statistical evidence. Even calibrated contradiction is not a formal proof.

Accepted knowledge records the evidence bundle and applicable policy. Quarantine records preserve rejection reasons and permit new revisions. Conflicting accepted claims remain visible with their contexts and unresolved disagreement. Source retraction or verifier invalidation marks dependent claims stale and removes them from trusted retrieval pending reassessment. Publication uses a transaction checking current source, policy, evidence, and revision versions. Database constraints enforce record consistency; they cannot establish that an external model verdict is true.

The pasted mutation implementation was rejected as a publication gate. Its self-consistency checks miss source omissions and can pass vacuous inputs.

### Retain provenance and corroborate every accepted claim

The ingestion flow is source capture, normalization, extraction, provenance, corroboration, verification, decision, publication, and later reassessment. Store a durable stage result and request key at every boundary. Upload and extraction stream bounded chunks; untrusted parsers and expensive evaluators use bounded isolation inside Titan.

Provenance records source identity, content digest, version, retrieval time, authority, rights, spans, transformations, extractor, model, prompt, and evaluator configuration. Link claims to exact supporting and opposing evidence, derivations, assumptions, and review decisions. Preserve original bytes separately from normalized text. A digest identifies content; it cannot establish factual accuracy or source independence.

Corroboration checks whether additional evidence independently bears on the same scoped claim. Track copied publications, shared upstream sources, common extraction models, and repeated evidence so they cannot inflate agreement. Normalize subject, units, dates, jurisdiction, and applicability before comparing claims. Retain supporting, contradicting, and insufficient evidence with attribution and uncertainty. Missing independent evidence blocks policies that require it; a majority vote cannot substitute for corroboration.

Apply the source-grounded formal, mutation, and NLI checks below before transactional acceptance. Calibration policy defines which evidence can authorize which domain and what needs human review. Keep unresolved conflicts visible on the problem blackboard and outside trusted retrieval where policy requires. Source retraction, corrected evidence, or invalidated evaluation propagates through provenance links to claims, tasks, campaign decisions, and release evidence that relied on them.

### Follow the complete scratch-pad delivery flow

A feature begins with a native Titan specification requirement and a declared operation. OpenSpec records this repository proposal, not a required product workflow. Its schemas feed HTTP, MCP, typed clients, capability references, and scenario inputs. Tests use packaged CLI and SDK consumers against the real Docker service and PostgreSQL through the configured ingress. SDK means software development kit. Browser scenarios exercise the actual dashboard and documentation output. Model responses remain versioned stubs; no test launches paid inference.

Test the public routes through ingress embedded in the Titan server. Retain the sibling's HTTP/1.1, HTTP/2, and HTTP/3 acceptance matrix, TLS, routing, streaming, and security checks. TLS is the encrypted transport protocol. Package required ingress engines within Titan; add no reverse-proxy container. Negotiate each declared protocol and check certificate trust without silent fallback or private-port bypass. Test MCP transport revisions separately. Keep test identities and certificates separate from production configuration. Report missing protocol evidence as pending and block the affected delivery claim.

Keep unit, integration, and end-to-end tiers, shared factories, complete required coverage, installed-package checks, and negative cases. A shared recorder consumes asserted results; it does not replace assertions or turn a skipped case into a success. The full local Docker gate includes formal checks, API and MCP parity, SDK and CLI consumers, dashboard acceptance, documentation generation, site build, and documentation browser checks. Run each required phase once per complete verification attempt and preserve every phase result. Any required failure blocks release.

Retain the sibling's complete behavioral flow with PostgreSQL and the approved two-container boundary. Exclude its private credentials, SQLite database, and engine socket access. Shared Docker and Podman commands start the checked installation plan. Product, plugin, and document-rendering capabilities run inside Titan without privileged mode or unrestricted host Docker access. Ordinary focused checks remain available during development but cannot certify a complete release.

### Observe every layer with OpenTelemetry

Instrument traces, metrics, and structured logs across public ingress, SDK, HTTP and MCP adapters, operation pipeline, PostgreSQL boundaries, queues, execution modules, harnesses, ingestion, verification, calibration, steering, configuration, and upgrades. A trace links the stages of an operation. Metrics measure rates, delays, resource use, and outcomes. Structured logs record diagnostic events with declared fields. Pin the TypeScript instrumentation and conventions and test them across the complete lifecycle.

Propagate checked trace context across network calls, committed queue envelopes, retries, and executor reports. Link asynchronous attempts rather than representing them as one uninterrupted request. Correlate scoped problem, workflow, operation, and attempt identifiers without putting unbounded identifiers into metric labels. Ignore telemetry context for authorization. Drop forbidden baggage and exclude credentials, document bodies, prompts, and private payloads from default attributes and logs.

Titan includes OpenTelemetry collection, processing, and bounded export within its server. PostgreSQL stores the queryable traces, metrics, and logs with retained local data. OTLP is the OpenTelemetry Protocol used to exchange signals. Accept checked OTLP input through Titan's registered ingress and apply current permissions. Add no telemetry collector or storage service. Configure retention, sampling, exporter queues, attribute limits, and access through the same settings registry. Qualify collection, storage, and queries without a paid hosted account.

Provide scoped trace, metric, and log panels inside Titan. Link them from KB ingestion, tasks, workflows, swarms, releases, incidents, and upgrade operations. Show queue delays, retry rates, stream lag, module saturation, calibration drift, and telemetry collection health. A failed telemetry collector inside Titan produces a visible degraded state and dropped or delayed signal counts. Sampled telemetry cannot replace authoritative audit events, provenance, proof reports, or acceptance evidence.

Test complete signal propagation through real collection inside Titan and PostgreSQL telemetry storage, including retries, export failures, sampling, cross-workspace access, and dashboard drill-down. The [steering and operations revision](research/steering-and-operations.md) records the primary telemetry references and remaining decisions.

### Put every capability and setting in the dashboard

Keep a complete control manifest derived from the service-operation and configuration registries. It maps every capability, operation, setting, and configuration field to a dashboard location, control, permission, browser case, and generated guide. A search and navigation index makes all entries discoverable. Missing mappings and unregistered configuration reads fail release. Inspect environment, startup arguments, configuration files, database overrides, and update engine inputs so the registry cannot conceal hidden settings. A decorative button or a raw API link without a working control does not satisfy coverage.

Each setting declares its data type, help text, scope, default, permitted range, dependencies, source, desired value, effective value, and apply mode. Cover application, workspace, harness, model, workflow, swarm, knowledge, ingestion, calibration, stream, storage, identity, telemetry, retention, update, and deployment settings. Runtime, bootstrap, environment, and update engine configuration all remain in the manifest. Every setting changes without restarting the Titan server process. Do not hide difficult fields or require manual file edits for normal configuration changes.

Use guided schema-driven forms with field-specific editors where needed. Users preview dependent effects, save against an expected revision, and see validation errors beside the field. Permission checks govern who can change each scope. Secret controls show configured state and permit replacement or rotation without revealing stored bytes. Imported configuration follows identical checks and cannot expand authority.

Settings apply through checked changes and report the active revision. Titan prepares replacement resources before switching active connections, storage, identity, or telemetry settings. It checks installation authority and resource health before the switch. Configuration changes preserve active work and do not restart the Titan server process. Failed checks keep the last working resources and values. Keep desired and effective revisions distinct when application fails. Record change history, prior values or secret references, actor, reason, and rollback outcome. Auth or ingress changes cannot lock out the installation without the declared recovery mechanism.

### Keep the rolling release current with controlled upgrades

Titan checks a configured trusted release feed on its own schedule and exposes check-now in the dashboard. Show current and available versions, release notes, compatibility, check time, and source health. An unreachable feed means unknown or stale status, not up to date. Tests use a controlled release feed and require no GitHub Actions or external release publication.

Automatic installation is disabled until an authorized user enables its policy. The dashboard controls channel, schedule, maintenance window, compatibility rules, approvals, and automatic-upgrade scope. A manual upgrade and an automatic upgrade use the same durable operation. Enabling the policy is recorded standing authority within that scope; discovery alone grants no installation authority. Revoking the policy stops further automatic admission without inventing cancellation of a running migration.

Before execution, verify trusted release metadata and signatures, exact artifact digests, host architecture, schema compatibility, required release evidence, disk capacity, backup, and recovery prerequisites. Pin the accepted plan to those artifacts. Never execute arbitrary commands supplied by a client or install by mutable latest tag alone. Check application, SDK, executor, configuration, and database version compatibility, including mixed-version operation during transition.

Titan performs approved upgrade and configuration plans through its built-in update capability. It checks installation authority, signed plans, exact targets, backups, compatibility, drain, and recovery before application. Ordinary operations and plugins receive no unrestricted host Docker access. Missing installation authority produces a visible blocked plan. Do not add a separate deployment controller. Show bootstrap health, pending plans, and installation grants in the dashboard. Expose no general shell through MCP. Qualify bootstrap and recovery on every declared host before claiming complete upgrades.

Record upgrade checking, verification, planning, drain, backup, migration, rollout, health verification, resume, completion, and failure. Serialize competing upgrade operations. Stop new dispatch during the declared drain phase and reconcile active harnesses and uncertain effects. Checkpoint durable queues, blackboards, channels, configuration, evidence, and stream cursors. Resume only compatible assignments after readiness succeeds. A single-instance deployment can require downtime; rolling release does not promise zero interruption.

Retain operation journals outside the replaced process so dashboard progress survives service restarts. On failure, select only a compatible rollback with verified data recovery. Never downgrade a migrated database blindly. Record pending recovery and preserve backups when automatic rollback cannot establish safety. Expose status, logs, traces, prior releases, rollback actions, and recovery guidance through the dashboard and MCP. Formal models and crash tests cover exclusive upgrade ownership, plan authorization, stale attempts, and recovery transitions.

### Deliver the SDK through a private local pipeline

Generate the npm SDK from the common operation contracts while testing parity with MCP. Cover every declared capability, async operation, error, pagination path, and stream. A TypeScript SDK does not select TypeScript as the backend. Consumers call the public ingress and use the same local or distributed identity mode.

The trusted local pipeline builds and packs the SDK, scans its contents, uploads it to a private local npm-compatible registry, and installs it into a clean consumer. Use short-lived test credentials without exposing secrets in packages, logs, or generated pages. Test real installation and use rather than workspace imports. Pin package provenance, contract revision, integrity, dependencies, and consumer results to the release candidate.

Local registry acceptance never implies publication to the external npm service. Keep external visibility, credentials, version reservation, and release authorization explicit. Promote only the exact verified tarball; do not rebuild unverified content after acceptance. No GitHub Actions or paid models are required by the pipeline.

### Generate every delivered document from checked scenarios

Keep scenario definitions, expected outcomes, reviewed explanatory text, and templates as authored inputs under the test and source ownership rules. OpenSpec artifacts remain planning inputs. A generation manifest lists every delivered README, package guide, setup guide, operator guide, architecture page, API reference, MCP guide, SDK guide, dashboard guide, and verification report. It names each producer, required scenarios, source inputs, and output path. No delivered documentation can bypass this manifest.

The end-to-end runner records checked commands, requests, responses, transitions, proof reports, and browser actions. A document combines those observations with reviewed explanations. Architecture pages consume the actual registry, package graph, and formal manifests. A passing generator does not prove a narrative claim; every stated behavior needs a corresponding checked result. Future plans stay in OpenSpec inputs and cannot appear as observed product behavior. Legal notices and licenses remain their authoritative source files, outside generated behavior documentation.

A required scenario runs across each applicable transport and deployment mode. A negative case passes only when the expected refusal occurs. Record which dependencies were real, simulated, or unavailable. A generated guide must identify stubbed model behavior and cannot imply a successful live-model evaluation.

Capture credentials through an exclusion policy before retaining exchanges. Apply authorization masking, redact secret-shaped values, and scan text, generated pages, assets, and screenshots before promotion. Use synthetic identities and public-safe fixture data for screenshots. Keep complete checked recordings under scoped artifact retention; published pages contain only the authorized, scrubbed projection.

Write candidate documentation into an isolated staging directory. Promote the complete version only after all required scenarios, manifest checks, secret checks, spelling, plain-language, links, diagrams, formatting, site build, and browser checks pass. A failure preserves the previous version and retains diagnostics. Atomic publication here means promotion of local build artifacts; external hosting remains a separately authorized action.

Each generated page records scenario identities, source revision, image digests, generator version, and evidence references. Missing coverage, stale output, or manual edits to generated files fail the release gate. Repeating independent scenario runs with the same pinned inputs must produce equivalent documented output after declared normalization. Only unstable fixture identifiers, timestamps, and timing display fields may normalize. Preserve raw checked values and never normalize failures, permissions, actual protocol results, or proof status away.

Handwritten output guides were rejected because they can drift from behavior. Rendering one recording twice was rejected as proof of end-to-end repeatability. Documentation remains subject to text and visual checks even though passing tests generate it.

### Write every document in plain technical English

Apply ISO 24495-1:2023 plain-language principles and ASD-STE100 Simplified Technical English to all project documentation. This includes authored OpenSpec inputs, templates, READMEs, generated pages, reports, and MCP skill and workflow instructions. Generated text follows the same rules as authored text.

Pin the chosen STE issue and writing rules before implementation. STE means Simplified Technical English. Maintain approved technical names and verbs with their permitted meanings. Define domain terms when they first appear. Use short sentences, active voice, one instruction per step, and consistent names. Keep procedures separate from descriptions. Preserve exact commands, API identifiers, source quotes, and legal text; explain them in plain language beside the unchanged material.

Check authored inputs before generation and rendered output before promotion. Report the file, location, rule, and suggested repair for each failure. A failing language check blocks documentation promotion and skill publication. Review technical names by their use and meaning; a spelling dictionary entry alone cannot approve them. No broad word-list or file exclusion may bypass the language rules.

Automated checks enforce only the rules they actually implement. Retain the checked rule set and a reader review for meaning and usability. Do not describe a short-sentence checker as full ISO or STE certification. Record unimplemented checks as pending. The [language and MCP revision](research/language-and-mcp-skills.md) identifies standards and inspected sibling code.

### Build the dashboard from the sibling blog's visual language

Use the public blog in `../sndv.xyz` as the visual reference. The inspected tokens use warm orange `#f8bb5c`, charcoal `#2b2b2b`, and light grey `#f3f5f6`. Light surfaces use white, borders use `#d3d6d5`, and normal accent text uses `#805000`. Dark mode uses charcoal surfaces and orange accent text. These are source token values, not newly guessed colors. Preserve separate foreground, background, border, accent, focus, and status roles.

Adapt the blog's strong display headings, readable body text, compact monospace metadata, topic filters, restrained borders, and spacing rhythm. Keep dashboard headings smaller than the blog's promotional headings so operational content stays visible. Use licensed, locally served Inter and Bricolage Grotesque with recorded notices and deterministic browser-test fonts. Do not copy private CV data, proprietary fonts, photos, article content, or deployment configuration.

Build local reusable components for the application shell, workspace switcher, navigation, filter toolbar, search, paginated tables, status badges, timeline, detail panel, code viewer, and evidence links. Add loading, empty, failed, unavailable, stale, and permission-denied states to each data component. Use the same tokens in the dashboard and generated documentation site. Reuse public component patterns without importing Next.js-specific blog components or introducing a runtime dependency on the sibling checkout.

Provide scoped views for specifications, priorities, backlog, channels, blackboards, teams, runs, campaigns, task queues, KB, personas, skills, workflows, delivery, operations, and verification. Detail views connect pinned revisions to candidate files, challenges, decisions, and proof reports. Lists remain bounded and retain filter and selection state in shareable authorized links. A disconnected event stream displays stale data with its last update and reconnect state. Unknown, incomplete, and failing proof results retain distinct labels. A green check is never inferred from missing evidence.

The dashboard uses shared reads and declared mutations under the current identity. People create problems, edit specifications, prioritize backlog, join channels, assign tasks, review evidence, and approve or pause work. MCP exposes those same operations. Existing run inspection remains available. Every control uses expected revisions, current grants, confirmation where required, and retained audit events.

Require keyboard operation, visible focus, semantic headings and tables, readable status text, reduced-motion behavior, and layout checks at narrow and wide widths. Status uses text and icons in addition to color. Use the documented text contrast threshold and inspect every actual foreground/background pairing. Orange backgrounds use charcoal text; orange text is reserved for sufficiently dark surfaces. Test actual browser interactions, focus order, filtering, pagination, evidence links, and reconnect behavior.

Keep visual comparison baselines in a pinned browser and font environment. Review baseline updates against the recorded blog reference and retain screenshots with the generated dashboard guide. A screenshot comparison does not replace interaction checks or real Mac and Windows host acceptance. The reference palette and contrast evidence are in [the dashboard and documentation assessment](research/documentation-and-dashboard.md).

A color-only patch was rejected because it leaves navigation, components, and operational states unchanged. Copying the blog layout literally was rejected because a dashboard needs dense, readable task and evidence views.

### Verify coordination, selected code, and service boundaries

Formal verification is a repository and release feature, not only an ingestion tool. Use TLA+ to describe concurrent service transitions and TLC to explore configured finite models. TLA+ is a language for specifying state changes. TLC checks those specifications for invariant violations and progress failures.

Model task claiming, lease expiry, duplicate delivery, cancellation, membership revocation, publication, and shared budget reservations. Include specification invalidation, backlog readiness, blackboard revision conflicts, stream revocation, and release authorization. Also model steering, configuration revision guards, upgrade admission, drain, and recovery. Include demand dependencies, request resumption, persona separation, correction invalidation, and arbitration decisions. Check that stale attempts cannot commit, results apply once, revoked grants cannot authorize a new commit, and outstanding reservations stay within the configured maximum. Specify progress assumptions, including eventual executor availability and fair scheduling. A permanently disconnected executor cannot satisfy an unconditional eventual-completion claim.

Store models, configurations, property names, assumptions, and expected failing variants in the repository. A deliberately broken fence, authority check, or reservation rule must produce a counterexample. Retain the explored state bounds and completion status. Timeout or partial exploration does not pass. Finite exploration is evidence within those bounds, not an unbounded proof.

Use the checked Dafny JavaScript output for selected pure decisions called from TypeScript. Retain the successful research checks as bounded evidence, not complete release qualification. Check preconditions, postconditions, invariants, and termination of the selected decision code. Prove grant intersection, lease-result acceptance, exact budget arithmetic, and arbitration admission guards in this module. The service calls the generated module instead of maintaining a separately handwritten decision implementation.

First prove a small module and run its executable output under the selected runtime in both target architectures. Test module imports, generated runtime dependencies, exact integer conversion, invalid input rejection, and deterministic output. This compatibility spike is a blocking tool-selection gate. If it fails, choose another reviewed executable proof path; do not silently substitute tests or a separate unchecked implementation. Do not treat one architecture passing as proof that the other architecture passed.

Pin the compiler, solver, runtime dependencies, source digests, build flags, and generated output. Refuse unchecked assumptions, admitted claims, skipped verification, proof timeouts, missing obligations, and edited generated output. Explicit external assumptions remain in the reviewed proof manifest. Compiler correctness, runtime behavior, database transactions, and wrappers remain trusted boundaries with integration checks.

Schema-checked wrappers reject out-of-domain values before calling proved functions. Database transactions obtain current state and apply checked decisions with expected-version conditions. Trace checks compare real database and MCP operation events against permitted model transitions. Crash and concurrency tests cover the transaction boundary that a pure-code proof does not establish.

Expose scoped verification operations through the same HTTP and MCP registry: list declared properties, request checks, inspect status, retrieve reports, and retrieve counterexamples. These operations select approved repository check definitions. They do not accept arbitrary proof-tool commands or file paths. Checks run inside the Titan container with resource limits and without provider secrets or host Docker access.

A report binds the repository revision, workflow or skill revision, generated code digest, service image, tool images, property set, configuration, assumptions, and result. Only the trusted verification runner can issue an attested result. An authored artifact cannot submit its own passing verdict. Publication and release gates reject stale, missing, failed, or unresolved required reports. Runtime API and MCP calls retain their contract checks even after proof gates pass.

A containerized local verification command runs proof checks, generated-code checks, database contracts, protocol tests, fake-harness campaigns, and generated documentation acceptance. It emits machine-readable reports and a readable summary. Tools and images are pinned; dependencies can be prepared before the offline run. GitHub Actions and paid model inference remain outside automated verification.

Model checking alone was rejected as a code-proof claim. Handwritten solver formulas detached from running code were rejected because they can prove a different implementation. Proving the entire monorepo was rejected as an unsupported claim; every report names its verified scope and remaining assumptions.

### Keep code fidelity through existing execution contracts

Reuse current runner behavior, backend contracts, file observations, candidate commitments, review rounds, and retained run evidence. Replace SQLite-bound persistence and process ownership before including reused packages in the v2 dependency graph. An executor associates every artifact with repository revision, retained candidate digest, command, exit status, environment, and producing identity. Changed code dependencies invalidate earlier checks before promotion. Shared live work remains an explicit cooperative mode with its existing limits. Isolated checkouts are available for unrelated assignments; publication rechecks their base and integration result. The coordinator never equates an accepted message with a successful build or authorized publication.

Service contract tests run against HTTP and MCP with scripted clients and fake harnesses. Storage integration tests run against real containerized PostgreSQL in every deployment mode. Recovery tests interrupt state transitions, duplicate delivery, revoke membership, expire leases, and reconnect observers. Solver examples use real bounded solver runs. Language integration tests use fixtures; live calibration is a separate authorized activity. No automated suite launches paid inference. Verification remains local; GitHub Actions are outside the authorized workflow.

Porting may be required by the selected runtime. Reuse contracts and retained behavior rather than requiring reuse of TypeScript source or discarding earlier evidence.

### Treat scripts and workflow execution as complete capabilities

Scripts are versioned catalog entries in the same MCP and API. Their records contain source files, language, entry point, input and output contracts, toolchain needs, permissions, and limits. Bundled profiles cover shell, PowerShell, SQL, Rust, Python, TypeScript, C, C++, JavaScript, and MJS. The language registry allows extensions. Editors save and display source when the server lacks its tools. Execution checks each chosen executor and reports missing or incompatible tools. A persona describes the assigned role; it does not replace the real person or agent identity.

Workflow steps bind the required personas, skills, scripts, and scoped knowledge by exact revision. Script-only and human steps remain valid actions. The plan declares serial order, parallel branches, joins, conditions, inputs, outputs, deadlines, retries, backoff, and failure policy. PostgreSQL retains each assignment, turn, attempt, result, and event. Current grants and task ownership govern each transition and result. Uncertain external effects require inspection before an action is repeated. A list of skill links cannot represent this execution contract.

Planning resolves a workflow without running scripts. Emulation uses the same validated plan and scheduling rules with isolated files, mocked tools, and a controlled clock. Each report identifies actual script execution, substituted actions, missing tools, and retained results. Runtime checks block undeclared file, network, process, and database effects. A mock cannot establish that an unavailable compiler or interpreter works. Emulation and live execution remain separate run modes in the dashboard and audit history.

The dashboard provides a script editor, named workflow controls, language diagnostics, emulation reports, and live run inspection. It shows who owns each task and turn, permitted work, retry delays, errors, inputs, outputs, and knowledge links. Protected details stay within current grants. Lost connections mark the last observed state stale and use retained event replay after reconnection. Required formal reports bind critical scheduling and ownership decisions to the exact model and executable revision. Emulation, tests, and mutation results cannot stand in for those proofs.

Titan-owned runtime and delivery code remain TypeScript. User-authored scripts are artifacts executed only through declared, authorized language capabilities. This distinction keeps multilingual authoring without introducing another product service or hiding a second implementation stack. A language extension does not expand permissions or add infrastructure automatically. Installed-client and browser tests must exercise the complete lifecycle and generate its guides before delivery.

### Seeded workflows and message templates

Use a versioned seed manifest with stable item identities and content hashes. A seed is a starter item installed with Titan. Record each applied seed and each user removal in PostgreSQL. Repeated startup must not recreate removed items. Update an unchanged starter only through a recorded migration. Preserve user edits and pinned versions. A hard reset requires explicit scope and a backup check before it recreates starter content.

Store message templates as versioned catalog items with typed fields. Render them as data. Do not execute expressions or send a message during preview. Workflows pin templates and scripts by version. The authoring preview uses the same render operation as the API and MCP. Output rules cover Markdown, provider messages, and delimited files.

Ship a native specification-to-delivery starter and script-only recipes. One recipe runs SQL, then Python, then formats comma-, pipe-, and tab-separated files. Retain the exact source versions, input hashes, actual toolchains, rows, errors, and output hashes. Missing tools must produce an unavailable result. They must not block editing or look like a successful run.

### Multiplayer tutorials and Kubernetes packaging

Run installed harness clients through the actual Titan operations and message path before recording their shared behavior. Cover three harnesses owned by two people on one Titan. Cover three federated Titans. Cover three federated Titans joined to one hosted coordinator. Each tutorial agrees on a backlog, assigns work, runs independent challenges, and adds permitted knowledge. Retain a scrubbed trace for repeat tests without new model calls. Changed contracts must invalidate affected traces.

Use a Helm chart without bundled service dependencies. Helm creates Kubernetes resources from checked templates. The chart installs only Titan and PostgreSQL. Persistent volumes keep database and user and project artifacts across replacement. Local image build and load commands share the Docker or Podman command path. Rendered chart checks do not replace an actual local-cluster installation test. Hosted readiness requires checked authentication and encrypted ingress.

### User and project files

Use the same Titan server for indexed artifacts and file transfers. An artifact is a saved file with indexed details. Choose local folders by default. Offer an optional adapter to a separately managed S3-compatible endpoint, including MinIO or RustFS. S3 is an object storage API that addresses files by bucket and key. Do not install an object storage service with Titan. This preserves the required server and database boundary.

Keep distinct registered user and project roots. Store artifact records, revisions, grants, transfer sessions, and pending cleanup in PostgreSQL. Record owner, scope, media type, byte count, checksum, tags, storage reference, and links to work or knowledge. A checksum identifies file contents. Local files stay under explicit mounted folders outside disposable containers. Public identifiers never contain host paths. Do not serve arbitrary host folders or expose a general S3 server from Titan. The requested S3 compatibility belongs to its storage adapter.

Both adapters implement checked writes, reads, inspection, listing, deletion, and transfer cancellation. Pin the vendor SDK and required operation profile. Check configured endpoint behavior before activation. RustFS documents selected tested operations and excluded edge cases. Do not assume complete MinIO or Amazon S3 equivalence. Retain the provider version and limits in adapter reports. See [the storage assessment](research/user-space-artifacts.md) for primary sources and the current implementation gap.

File bytes use HTTP streams with bounded buffers and concurrency. MCP tools create upload sessions, inspect progress, finish or cancel transfers, and request download details. The SDK wraps those operations and byte streams. Tools do not embed whole files in JSON. Enforce file size, space quotas, deadlines, cancellation, and checked hashes while streaming. An entity tag identifies a revision; it does not replace a content checksum. Implement range and conditional downloads against exact revisions.

Use durable states for pending, ready, failed, and deleting files. Write pending index records before transfers. Mark files ready only after checking stored bytes and checksums. File storage and PostgreSQL cannot share one transaction. Reconcile interrupted transitions on restart through durable sessions and repeat-safe operations. Multipart transfers retain checked part receipts. Cleanup removes only owned abandoned data after its retention deadline. Backups pair an index checkpoint with file revisions and checksums. Restore refuses readiness for missing bytes.

Indexing means searchable file details and links, not automatic acceptance into trusted knowledge. Search filters scope, project, owner, name, type, tags, date, state, and linked work. Page cursors remain bound to query and access scope. Requested content ingestion uses the existing checked ingestion pipeline and pins the original file revision. User metadata cannot replace checked size, hash, ownership, or storage facts.

The dashboard provides file browsing, filters, upload and download, progress, cancel, retry, revision details, links, and deletion. Use safe previews with type and size limits. Current permissions apply to index results, counts, previews, transfers, and event replay. Server-sent events report bounded progress and committed transitions. OpenTelemetry records transfer outcomes and capacity without file contents, signed links, or credentials.

Storage controls include roots, endpoints, buckets, regions, key prefixes, secret references, limits, and retention. Prepare and check replacement resources before switching settings without restarting Titan. Active transfers and prior revisions retain their storage reference. Moving existing bytes requires a separate checked migration with retained recovery state. External destination rules reject private network access unless the owner explicitly registers that destination. Never follow unapproved redirects.

Proxy transfers through Titan by default so access checks remain current. Optional signed direct transfers bind operation and revision and have a visible expiry. Revocation blocks new transfers; already issued provider links can remain usable until expiry. Show that limit before enabling direct links. Preview active content without executing it. Reject traversal and symbolic link escapes before any file access. Retention and deletion respect active references and recorded recovery rules.

Use isolated mocked S3 servers and installed SDK clients against pinned primary contracts. Keep actual RustFS and MinIO execution separate from mocked contract results. Generate guides only from passing installed-client and browser journeys. Include failure, restart, backup, access, and limit cases. No provider account, additional persistent container, or paid service is required for these checks.

### Author automations and schedules inside Titan

Keep automation definitions, activation state, schedules, signal receipts, runs, and effect receipts as separate versioned PostgreSQL records. They share the existing catalog, work, permission, and event contracts. An automation chooses inputs and an action. A workflow describes multi-step work. A schedule decides when to signal an automation. Multiple schedules can target the same approved automation. Disabling one schedule does not disable manual signals. No host cron job, extra container, message broker, or separate worker service is required.

Keep the complete lifecycle in the operation registry. Include automation and schedule create, read, search, update, archive, copy, import, export, preview, enable, and disable. Also include signal admission, test operations, run inspection, cancellation, and checked retry. HTTP, MCP, skill guidance, and the installed SDK use those contracts. The dashboard exposes named forms and working controls for each operation. Advanced JSON remains an optional highlighted view.

Draft edits never replace the active revision. Activation pins the checked definition, action targets, input schema, persona and skill bindings, and execution policy. New records and imported records start disabled. Enabling records standing authority only within the selected grants, effects, and limits. It does not grant unrestricted process launch, network access, message sending, or paid inference. Preview and emulation remain possible without live activation. They cannot silently enable work.

Use a bounded internal scheduler that reads retained due state from PostgreSQL. Avoid an in-memory timer as the source of truth. A transaction checks schedule state, the current active revision, execution grants, and ownership before admission. It creates a unique occurrence and run, advances due state, and records the notification together. The occurrence key includes installation, schedule revision, and intended UTC instant. A request key also binds an external signal to its source and checked payload. Repeating the same occurrence or source event returns the saved receipt. Reusing the key with changed input returns a conflict.

Choose a declared five-field cron profile: minute, hour, day of month, month, and day of week. Permit documented numeric fields, wildcards, lists, ranges, and steps. Refuse undeclared seconds fields or parser extensions. Pin and assess the parser before implementation rather than creating a second calendar algorithm. Preview and execution use the same parser and time-zone data. Record their versions in schedule reports. Use UTC unless the user selects an explicit IANA time zone. Show both local times and UTC instants. The day-field rules follow the declared profile, including either-day matching when both day fields are restricted. See the [OpenBSD cron reference](https://man.openbsd.org/crontab.5) for that convention. Titan does not execute the command field of a host crontab.

Also provide fixed intervals and one-time dates. Each schedule declares start, optional end, overlap, lateness, and missed-run rules. Default calendar behavior skips missing local times and chooses the first occurrence of a repeated local time. Any alternative requires an explicit policy and a visible preview. Test daylight-saving transitions, leap dates, backward clock movement, long outages, and unsupported expressions with controlled time. Database time governs due admission and leases. A timer only requests another bounded scan. Reject invalid or impossible schedules rather than silently changing them. Do not equate time precision with an unmeasured dispatch latency guarantee.

Missed runs use a visible choice: skip, combine into one run, or limited catch-up. Store skipped and combined occurrences for inspection. Limit each scan, catch-up batch, pending queue, payload, output, concurrency, attempt count, runtime, and budget. Use fair workspace admission. A full queue records delayed or refused admission according to policy. It never silently acknowledges accepted work that has no retained receipt. Loop prevention carries source and correlation history with a bounded chain length. Self-generated events cannot create unlimited runs.

Bind script actions to the shared script executor, language checks, file scope, and output contracts. Missing interpreters or compilers allow draft authoring but block real execution. Bind workflow actions to the existing workflow engine, including personas, skills, parallel steps, challenges, and Titan review gates. Registered plugins can add action types through the same versioned restricted contracts. There is no separate automation language for repeating workflow execution logic. An unavailable target fails visibly rather than becoming a successful empty action.

A harness action creates a durable job and signal addressed to a permitted person, harness, or group. A connected harness reads or receives that signal, acknowledges it, and claims the job using the existing ownership protocol. Launching a local harness uses a separately registered restricted capability. It checks the executable, project, effective identity, allowed tools, and budget. An offline harness leaves work queued. Requested, delivered, acknowledged, claimed, running, and final states remain distinct. Notification delivery cannot establish task completion or restart a chat session. Installed harness tests check the actual job claim and result protocol, not only MCP discovery.

External adapters normalize checked provider events before signal admission. Pin their provider documentation, wire schemas, and installed SDKs. Validate signatures or authenticated sources, event filters, current grants, and input limits. Credentials remain protected references. Emails, documents, templates, and plugin output are data; they cannot expand the automation's authority. Email actions retain permitted mailbox, message, thread, destination, and effect identity. A summary can create scoped draft knowledge through normal ingestion. It cannot mark its own claims as checked evidence.

Retries use shared work attempts, increasing ownership fences, retained request keys, bounded delay, and deadlines. A lost acknowledgement after a possible external send creates an uncertain effect. Reconcile the provider receipt or require an operator decision before repetition. Do not promise exactly-once external delivery. Disabling blocks new admissions immediately after the saved change. Already admitted or running work remains visible and follows explicit pause, drain, or cancellation controls. A disable response cannot claim that an external process or send already stopped.

Expose plan preview, controlled emulation, and separately authorized live tests. Preview reads and checks a plan without creating live work. Emulation uses isolated files, mocked integrations, controlled clocks, and declared deterministic harness responses. It records actual script execution separately from substituted actions and unavailable tools. Live tests require the same current effect grants as normal runs. No test operation advances active schedule cursors or silently enables a record. Retain the tested definition and fixture revisions so an edit invalidates affected reports.

The dashboard shows active and draft revisions, trigger sources, input fields, action pickers, schedule previews, effective identity, limits, and next due times. It includes enable, disable, signal, preview, emulation, live test, pause, cancellation, and checked retry controls. Lists have filters and pagination. Run views link the schedule, source signal, action, harness ownership, attempts, delays, errors, uncertain effects, and output artifacts. Connection loss marks observed status stale. Keep keyboard access, visible focus, labels, error summaries, and narrow layouts within the existing accessibility gates.

Record audit history and linked OpenTelemetry traces, metrics, and logs from admission to final action results. Exclude credentials, private message bodies, and unrelated knowledge. Use the existing scoped streams and cursor replay. Backup definitions, active revision pins, schedules, due cursors, signal keys, tasks, effect receipts, and referenced artifacts together. Restoring another copy preserves inspection but fences effect admission until an owner checks its execution authority. Migrations preserve compatible enabled state; failed compatibility checks pause affected work with visible reasons. Federation uses existing delegated ownership terms rather than each member executing copied schedules independently.

Model duplicate admission, active revision changes, disable, missed runs, restart, lease expiry, and uncertain effects. Bind selected executable admission guards to checked formal reports. Retain counterexamples that remove occurrence keys or ownership fences. State assumptions about database transactions, clock behavior, executor availability, and provider receipts. These checks do not prove external systems or every operating system correct.

Host cron and a separate scheduler were considered. They would split ownership, restart recovery, and user controls across another system. Keep scheduling inside Titan instead. Treating every automation as a workflow was also considered. It would confuse what starts work with what the work does. Retain separate automation and schedule records while reusing the existing workflow engine for actions.

Generate the full automation guides only from passing installed-client and browser journeys. The authored journey plan is [automation acceptance journeys](research/automation-journeys.md). It covers actual script output, scheduled cadence, mocked email replies, summary workflows, harness job completion, and negative cases. Test instances have blocked external egress. No live mailbox, provider sandbox, paid model, or additional persistent service is needed. A mocked reply is not a real email delivery claim.

## Risks / Trade-offs

- A restarted schedule can send an effect twice → Retain unique occurrence keys and reconcile uncertain external receipts before retry.
- Clock changes can hide missed work → Share parser rules between preview and execution and record skipped or combined occurrences.
- Automated input can request wider authority → Check current grants and treat message bodies and knowledge as data.
- A restored copy can repeat old actions → Fence restored effect admission until an owner checks authority.

- Network partitions can create competing authority → Fence shared commits by domain and term and require quorum for replicated succession.
- Graph replication can amplify false trust → Preserve source lineage and apply receiver ingestion gates without counting copied corroboration.
- Withdrawn data may remain at a disconnected peer → Stop trusted reuse and future disclosure while exposing unconfirmed removal.

- Broad configuration controls can misrepresent applied state → Separate desired and effective revisions and retain verified recovery.
- Self-upgrade crosses deployment authority → Use restricted approved plans, signed artifacts, durable journals, and explicit automatic policy.
- Sampling can hide operational facts → Keep authoritative evidence separate and show telemetry loss.

- Native planning could become a second source of truth → Use Titan records as authority and keep external planning integrations optional.
- A language comparison can hide scope cuts → Freeze the complete compliance matrix before measuring candidates.
- Streaming can exhaust shared resources → Bound buffers and subscribers and test loss, replay, and revocation.

- Docker host boundaries can differ → Require real Mac, Windows, and Linux acceptance evidence.
- A proof can describe different code → Compile selected verified code and bind reports to the executed build.
- Formal tools can block progress → Run the compatibility spike early and keep unknown or failed checks blocking.
- PostgreSQL adds a required service → Run checked startup, migrations, persistence, and recovery through the shared Docker and Podman command path.
- Shared knowledge can carry hostile instructions → Keep it separate from authority and require owner grants for tool execution.
- Independent reviewers can share blind spots → Record their provenance and use deterministic checks plus labeled evaluation.
- A stale executor can still change its own files → Fence service commits and reconcile local effects before reassignment.
- Statistical checks can accept false claims → Limit their domains, preserve uncertainty, and require explicit publication policy.
- Hosted identity and artifact storage remain integration work → Deliver local cooperation first and gate hosted release separately.
- A large pivot can stall delivery → Implement the migration slices below, each with a working end-to-end path.
- Generated documentation can hide missing coverage → Require a complete producer manifest and passing scenario references for every delivered document.
- Screenshot approval can hide broken behavior → Pair visual comparisons with browser interactions and authority checks.
- Existing uncommitted changes may contain unfinished behavior → Preserve them and establish a fresh implementation baseline before applying tasks.

## Migration Plan

The numbered task groups retain earlier identifiers. Apply the complete reference inventory and whole-stack TypeScript decision throughout implementation, regardless of task-file position. All groups remain part of one delivery; none defines a reduced final product.

1. Freeze a compatibility inventory of commands, schemas, journal formats, and SQLite dependencies. Preserve existing legacy work and evidence.
2. Apply the reference inventory and TypeScript ownership rules. Establish Docker, PostgreSQL, migrations, and local identity modes.
3. Run the verified-code compatibility spike. Add initial coordination models and failing counterexamples before implementing distributed decisions.
4. Deliver the native specification and backlog lifecycle, problem spaces, and complete catalog authoring through HTTP and MCP. Preserve supported legacy contracts through explicit adapters.
5. Add durable messages and a connected executor. Prove a restart without losing an acknowledged task. Add automation and schedule storage through checked migrations. Implement signals, shared action bindings, clock previews, and bounded admission. Then check restart, duplicate effects, disabled states, installed clients, and dashboard journeys before enabling schedules.
6. Deliver planned demand turns with persona assignments, structured requests, independent falsification, correction, and Titan arbitration against pinned evidence. Exercise the complete campaign with fake backends.
7. Add source-grounded ingestion and advisory calibration. Enable confidence gates only after held-out evaluation passes their declared policy.
8. Complete team identities, hosted ingress, artifact storage, workspace isolation, backup restore, and all deployment-mode checks.
9. Offer a preview-first importer for existing knowledge, personas, skills, workflows, and historical run references. Prefer portable exports. Keep any legacy database reader outside the v2 runtime and its container dependencies. Never rewrite live legacy journals or promote old claims as newly verified.
10. Deliver Titan federation with local and hosted membership, scoped organization hierarchy, graph exchange, authority fencing, and partition recovery. Deliver the extension contract, independent lifecycle, conformance kit, four provider adapters, and clean-consumer examples. Build complete dashboard controls, live steering, OTel collection, rolling updates, the private SDK pipeline, and the scenario recorder. Generate all delivery documentation from the checked scenarios and source inputs.
11. Run the complete Docker verification command and collect actual host acceptance evidence. Promote generated documentation only after site and browser checks pass. Production deployment remains a separate authorized action.

Rollback selects the previous service version and preserved database backup after a rehearsed restore. Versioned clients refuse newer incompatible storage formats before writing. An import failure leaves v1 intact; partial imports resume by retained identifiers or are removed within the new import scope. Do not downgrade a database in place or run both versions as competing writers.

## Open Questions

- Which mature consensus component and PostgreSQL fencing protocol satisfy the selected runtime, availability targets, and organization topology? Qualification requires measured failure evidence.
- Which organization-specific delegation, retention, residency, offline-use limits, and voter set will each network agreement declare? Network membership itself remains mandatory.

- Which trusted signed release feed and bounded installation authority will Titan use on each host? PostgreSQL is the telemetry store. Bootstrap and update recovery remain required delivery decisions.

- Which external npm visibility and release authorization policy should distribution use? The private local pipeline is mandatory.

- Which configured Dex connector or JWT issuer and hosted artifact store will each deployment use? Distributed authentication itself is mandatory.
- Which actual harness versions must the first compatibility matrix cover? Test current installed clients before selecting a protocol baseline.
- What workload, retention, recovery objective, and spending limits define hosted acceptance? No capacity or delivery-date claim is measured yet.
- Which claim domains, labeled cases, and human adjudicators can justify the first automatic ingestion policy?
- Which required dependency versions pass the complete TypeScript pipeline on both container architectures? Missing architecture evidence remains pending.
- Which Mac, Windows, and Linux hosts are available for real acceptance runs? Missing hosts remain pending release evidence.

## User reports and license checks

The shared registry prepares report drafts without contacting GitHub. All clients use the same schema and current workspace access. Common sensitive values are masked before the form link is built. The user must review the draft, open GitHub, and submit it. Security reports use a fixed private link with no report text. This path does not assert that private reporting is enabled for the repository.

License checks walk installed direct and indirect dependencies with bounded package, file, and text limits. Runtime notices retain the actual license text and a lock file hash. The blocking check also covers installed build and test dependencies. Missing terms, missing text, and stale notices fail the check. Package archives retain the notices. Runtime, image, system, font, and external harness reviews remain separate acceptance work.
