## Context

Titan already owns local runs, retained evidence, knowledge versions, coding backends, and tool servers. Their behavior and evidence remain useful. V2 replaces native installation and SQLite storage with one Docker-managed PostgreSQL stack. The requested change makes coordination available to one or multiple people and harnesses, locally or hosted.

A harness is the application running a coding agent. An executor is a registered process that performs assigned work. A campaign is a bounded plan containing work, challenges, and decisions. Alignment means agreement on the objective, constraints, acceptance rules, and authority. Calibration measures how well reported confidence matches observed outcomes on separate evaluation data. A lease gives an executor temporary ownership of a task. A fencing token identifies the current lease generation. An outbox is a durable list of messages written in the same transaction as the change they announce. Idempotency means repeating a request does not create another committed result. An invariant is a rule that must hold after every permitted transition. A proof obligation is a precise claim that a verification tool must establish. A counterexample is an execution or input that violates such a claim. A replica is another service instance using the same authoritative state. Backpressure is an explicit refusal or delay when configured capacity is full. Corroboration compares independent evidence about the same scoped claim. Telemetry is runtime measurements and diagnostic records. OpenTelemetry, shortened to OTel, provides the required trace, metric, and log instrumentation.

A demand is a versioned requested outcome. A turn is a bounded work step with a persona, pinned inputs, outputs, and gates. A structured request asks a named person or helper for an answer before its parent turn can continue. Arbitration is Titan applying agreed rules to current evidence and recording the permitted decision.

The reference architecture declares one capability and invokes it through a shared pipeline. Its in-memory event bus is useful for live observation, but cannot preserve work across a crash. See [research and counterexamples](research/assessment.md) for inspected files, sources, experiments, and limits.

A federation is a network of independent Titan installations with explicit sharing agreements. An authority domain is shared scope with one recorded owner. An authority term identifies its current owner generation. A quorum is the required agreeing set of coordinator voters. A graph projection contains only selected nodes, edges, and permitted evidence. A deletion marker records withdrawal without silently losing required audit history.

## Goals / Non-Goals

**Goals:**

- Keep the monorepo, required harness behavior, and full engineering practices. Use TypeScript throughout the Titan-owned stack.
- Make specifications, priorities, backlog, delivery, and operations native Titan capabilities without an external planning dependency.
- Include channels, per-problem blackboards, people, and distributed harness teams in the same MCP.
- Join independent local and hosted Titans into scoped organization networks with graph exchange and shared work.
- Require complete scratch-pad capability and layer parity, private SDK delivery, and integrated fitness evidence.
- Require Docker orchestration and PostgreSQL in every v2 mode, with no SQLite fallback.
- Offer built-in skill and workflow authoring through MCP.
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

The API uses a versioned path such as `/v2`. The shared remote MCP endpoint is `/mcp`. Local standard-input MCP is a thin client of the same application service, with the same authority checks. HTTP means Hypertext Transfer Protocol; MCP means Model Context Protocol. Use protocol negotiation and a tested compatibility matrix for the installed SDK and actual clients. MCP Tasks are an optional negotiated extension. Ordinary operation status tools remain available to clients without that extension. Do not copy the sibling's adapter assumptions into Titan without testing the pinned SDK.

Independent HTTP and MCP handlers were rejected because they drift in policy and errors. Omitting sibling capabilities or layers is not permitted. Inventory them and implement each with the required Docker and PostgreSQL replacements; retain source and acceptance links.

```mermaid
flowchart TB
  H[People and local or remote harnesses] --> A[Dashboard SDK CLI and MCP]
  A --> P[One operation registry and current grants]
  P --> B[Native specs backlog channels and blackboards]
  P --> K[KB personas skills and workflows]
  B --> D[PostgreSQL revisions tasks and events]
  K --> D
  D --> Q[Bounded queues and independent worker pools]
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

Use TypeScript for every Titan-owned application and delivery component in the existing monorepo. This includes services, workers, ingestion, orchestration, dashboard, CLI, SDK, plugins, provider adapters, tests, document generation, and release tooling. Keep the pinned Bun runtime unless a required dependency fails a reproducible compatibility check. A dependency failure requires a recorded resolution, not another application language.

The user selected this boundary to reduce moving parts. It replaces the earlier four-language selection process. Preserve its research as history; do not make those prototypes production dependencies. No separate Python, Go, or Rust application services or delivery scripts participate in v2.

SQL migrations, Docker definitions, formal models, and proof source remain checked artifacts. Packaged solver and inference engines can contain vendor native code or WebAssembly. WebAssembly is portable executable code loaded by the application runtime. TypeScript owns their bounded input, output, cancellation, resource limits, and admission checks. Do not equate vendor kernels with a second Titan application service.

Start isolated local mode with one TypeScript application image, PostgreSQL, and the required OpenTelemetry collector. Serve the dashboard bundle from the application. Use the same image for independently bounded API, ingestion, solver, inference, and executor roles. PostgreSQL owns queues and outgoing messages; no additional message broker is required by default. Distributed identity and replicated coordinator quorum use explicit deployment profiles. Telemetry collection remains required in every mode. Those profiles retain their required security, recovery, dashboard, and acceptance gates.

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

Replicas within one authority domain differ from independent federation members. Use a mature consensus implementation for replicated coordinator succession. Assess Raft against the selected runtime, required failure model, PostgreSQL transaction boundary, and complete operational cost before selecting the component. Do not write a new consensus algorithm or use message majority as work acceptance.

The designated hosted coordinator remains the preferred organizational authority. Its service replicas can succeed it only through the configured quorum protocol. Joining a laptop or hosted peer does not make it a voter. Voter membership changes require explicit approved configuration and protocol-safe transition. A single-coordinator deployment records that it has no replicated failover guarantee.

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

Separate API replicas, queue dispatch, ingestion workers, solver processes, language-model workers, and repository executors. Scale worker pools independently within configured CPU, memory, connection, queue, and workspace limits. CPU-heavy verification never runs on the request event loop. Worker crashes, timeouts, and exhausted retries retain stage status and diagnostics.

API replicas share PostgreSQL state, request keys, leases, and event history rather than process-local ownership. An outbox records committed notifications; live wake-ups are hints. Any replica can resume an authorized cursor. Use connection pooling, bounded batches, scheduling fairness, and admission control. A slow subscriber gets a bounded buffer and a recoverable disconnect rather than blocking ingestion or consuming unlimited memory.

Events identify stream, sequence, operation, task attempt, and schema version. Resume from a retained cursor, reject foreign cursors, and return a snapshot recovery path after retention gaps. Send heartbeats, disable proxy buffering, and test idle timeout behavior. Recheck access during long-lived streams and close revoked subscriptions. Client disconnect does not cancel durable work; cancellation is an explicit recorded operation.

Set workload, retention, recovery, and latency objectives before capacity tests. Measure ingest-to-publication delay, stream lag, queue depth, database contention, worker saturation, and fairness. Test added and lost replicas, slow clients, burst uploads, and database recovery. Publish measured capacity and remaining bottlenecks; Compose alone is not proof of multi-host orchestration or unlimited scale.

### Use PostgreSQL and Docker in every mode

Use one PostgreSQL implementation for authoritative data, task claims, request keys, membership, and message delivery. Docker Compose manages the service, database, migrations, executor, and optional verification tools. SQLite is excluded from v2 storage, caches, locks, and coordination. Map every existing SQLite dependency before adapting a runner package. Reuse its behavior only after replacing those dependencies; packaging the legacy runtime inside Docker is not this migration.

Transactions compare expected revisions and fencing tokens before committing. Serialize grant revocation and result commits through shared authority records and transaction checks. A result cannot commit against a grant whose revocation committed first. PostgreSQL row locks with `SKIP LOCKED` claim queue work. The application role cannot bypass workspace row policies. Connection pools set workspace context within each transaction. Application permissions still apply; row policies are an additional boundary.

Separate local and hosted databases do not synchronize automatically. Clients select one authoritative service for each workspace. Each source document and evidence artifact has a content digest. Explicit local folders hold durable files and are mounted into their assigned containers. Hosted storage adapters retain the same scope and receipt contracts. Database records reference durable artifact receipts. Publication refuses missing objects; reconciliation removes abandoned uploads after a configured retention period.

### Keep user and project spaces across container replacement

Container isolation does not replace Titan's user home or project space. Resolve the user's Titan home through the existing explicit home and `TITAN_HOME` rules. Its default remains `~/.titan`. Keep project knowledge under the selected project's `.titan` directory. Preserve legacy files during migration.

Each installation has an identifier and a local root at `<user-home>/v2/installations/<installation-id>`. Its separate folders hold PostgreSQL data, user knowledge files, artifacts, backups, telemetry, and configuration. Project files use `<project>/.titan/v2/<installation-id>/knowledge` and `artifacts`. An approved deployment plan can select other explicit local roots. It records their owners, scopes, container destinations, access modes, and recovery rules.

Compose mounts these host folders into the assigned dedicated containers. PostgreSQL alone mounts its data folder. The application cannot browse database files or the user's whole home. Executors receive only their assigned project mounts. Mount setup creates missing approved folders, checks ownership and permissions, and refuses links, overlapping private mounts, or a root owned by another live installation. Normal stop, container replacement, and upgrade preserve these folders. No anonymous or engine-hidden volume can become the only durable copy.

The host folders belong to the machine running Docker. A remote MCP caller's home path never becomes a server mount. Hosted installations use an explicit operator-owned state root and retain each member's private user scope. Container process identities do not replace human ownership. A database cluster has one installation owner; replicas use separate data roots and PostgreSQL replication.

PostgreSQL records identify knowledge scope, owner, project, revision, and artifact root. User knowledge stays available across that user's projects. Project knowledge belongs to its registered project. A query can request user, project, or both scopes. Combined results keep their scope labels and provenance. Same-name entries remain distinct. Reading both spaces never copies, publishes, merges, or promotes one into the other. Promotion needs an explicit authorized operation and fresh affected evidence.

Mounts provide persistence, not sharing authority. Current membership and grants still govern service reads, writes, search, events, and exports. The dashboard shows logical scope, configured local roots, effective mounts, ownership, storage health, and permitted relocation or restore operations. Changing a root requires a checked migration plan with backup and recovery. Reject unavailable or unsafe roots before readiness; never create a new empty database elsewhere as a fallback.

A single database contract avoids divergent local and hosted transaction behavior. SQLite and native database installation were rejected by the user's revised requirements. A distributed broker remains deferred until measured queue demand justifies another service.

### Make deployment modes reproducible

Use the same pinned application and PostgreSQL images for local owner, local team, hosted owner, and hosted team modes. Compose configuration changes identity, membership, ingress, capacity, and storage settings; it does not select different application implementations. Each workspace retains its own authority even in an owner-only installation.

Isolated local owner mode binds only to loopback and can run without authentication. It records an explicit local owner identity; authentication can be enabled without changing operation contracts. Local team mode requires distinct authenticated identities. Every distributed mode requires configured identity verification and encrypted ingress, including access over a local network. Team modes retain membership, invitations, revocation, and scoped sharing. Changing modes never makes an existing workspace public.

Database and artifact data live in explicit local folders mounted through the approved storage plan. The database is reachable only through the internal service network by default. A migration job completes successfully before application readiness. Database health checks control initial ordering; application retry and reconciliation cover later dependency restarts. Stop preserves local state folders. Destructive reset is a separate explicit operation.

The first release targets Linux container images for `linux/amd64` and `linux/arm64`. These are architecture labels, not observed compatibility results. Docker Engine runs them on Linux. Docker Desktop runs them on macOS and on Windows through its WSL 2 backend. WSL means Windows Subsystem for Linux. Select and record actual supported host versions during acceptance.

The service requires no host Bun, Python, PostgreSQL, or proof-tool installation. Streamable HTTP is the default MCP connection. A containerized standard-input bridge serves clients that require it, using the same operations and grants. Protocol output stays separate from logs, including Windows pipe behavior. Connecting an existing host harness does not require installing the Titan runtime on that host.

Executor containers mount only their assigned repositories and secret references. They do not receive a Docker socket or privileged access. A user may separately authorize a host executor; that path cannot weaken the default container boundary. Test source paths containing spaces, non-ASCII names, case collisions, line endings, permissions, and file-change visibility on each target host. A project-specific database root requires explicit deployment approval. Its dedicated database mount never grants an executor access to database files.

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

An extension adds capabilities without editing Titan core. A plugin is executable extension code in a restricted worker. Declarative extensions add skills, personas, workflows, knowledge inputs, and dashboard forms through existing checked schemas. They do not load arbitrary code into the service or browser. Both use the same registry, grants, catalog, and lifecycle gates.

Publish a language-neutral wire contract with bounded JSON requests over private HTTP between the core and plugin workers. The contract defines discovery, invocation, cancellation, health, events, errors, and version negotiation. Async operations retain durable identifiers and cursor-based status. This choice reuses Docker and the existing HTTP and queue layers. It does not choose the core implementation language. Plugins may use another language if they pass the same contract tests. Avoid in-process plugin imports and an additional mandatory extension runtime.

Each manifest names its owner, namespace, immutable artifact digest, compatible core and contract versions, dependencies, operations, events, settings, and permissions. Include secret references, permitted destinations, state schema, migration rules, health checks, and generated control definitions. Resolve dependencies before activation and reject cycles, missing versions, and protected namespace collisions. Published packages use verified publisher trust and digests. Private packages can use an explicit owner trust decision bound to the exact digest. Trust never grants additional runtime permissions.

Executable plugins run as restricted Docker workers with bounded CPU, memory, queue, and network use. They receive scoped credentials and expiring invocation grants. They cannot access core database-owner credentials, host Docker sockets, unrestricted repository mounts, or another workspace. Durable plugin state uses the PostgreSQL boundary with dedicated restricted storage access or approved state operations. Plugins cannot run arbitrary migrations against core tables. Enforce destination policies across redirects and address resolution. A failed worker cannot take down core planning or unrelated integrations.

The core admits plugin contributions through the same operation pipeline. Requests and events carry workspace, installation, plugin revision, origin, correlation, and authority. The dashboard renders checked forms and operation views from contribution schemas. The installed SDK uses schema-checked discovery and generic invocation for new operations; optional generated plugin bindings remain separate packages. MCP clients refresh changed tool lists or reconnect through their declared compatibility path. Plugin installation never requires another user-facing MCP endpoint, a core rebuild, or republishing the base SDK.

Treat every provider payload, issue, comment, and chat message as untrusted input. Provider identity maps explicitly to Titan identity and grants. Provider membership or a signed event does not grant acceptance, command execution, or publication authority. Imported claims enter the source-grounded ingestion flow with provenance and corroboration rules. External references become proposals or scoped requests on the native blackboard. Titan remains the arbiter of its demand and turn lifecycle.

### Qualify and update extensions without qualifying Titan again

Separate core qualification, extension conformance, and deployment health. Core delivery still satisfies the complete agreed scope. A private team extension does not require the team to reproduce every Titan coding rule, formal model, host test, or whole-product report. It must pass the published extension contract, boundary checks, declared operation tests, and affected dependency acceptance. Bundled repository-owned adapters retain the repository's full engineering rules.

Record exact core, contract, plugin, dependency, grant, and policy digests in each conformance report. Reuse unchanged core evidence only within its checked compatibility scope. A plugin-only update cannot change core code, protected schemas, or shared contracts under that classification. Such changes enter the affected core verification path. Missing or uncertain impact selects the declared boundary and dependency checks and blocks activation until compatibility is established. Do not silently force every private plugin release through whole-product qualification.

Use the restricted deployment controller for approved plugin worker plans; never accept arbitrary privileged container definitions. Give every plugin its own discovery source, version policy, update opt-in, permission approval, and lifecycle journal. Stage a trusted compatible artifact, check conformance, preview migrations and affected work, then activate after health checks. Retain running turn pins; drain or visibly migrate affected operations. Reject new privileges until explicitly approved. Preserve the old working revision when staging fails. Roll back only with compatible state recovery and reconcile uncertain external effects before retry. Plugin update policy does not enable core self-upgrade, or the reverse.

Disable and remove stop admission before draining or cancelling declared work. Retain audit, evidence, imported knowledge provenance, and readable historical results. Dependent workflows become visibly blocked until repaired. Expose all lifecycle controls, configuration, trust, permissions, health, pending work, and version history through MCP, SDK, and dashboard. Include plugin revision in OpenTelemetry and separate sampled signals from durable evidence. Model activation, revocation, drain, stale callback rejection, and single outcome commit at the core boundary.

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

For formal claims, a source-derived obligation is distinct from the candidate formula. Check that the assumptions and candidate are satisfiable before any implication or mutation test. An unsatisfiable conjunction of assumptions and a negated claim establishes implication within that encoding. It does not establish that the encoding matches prose. Preserve the mapping and independent review of that mapping. Start the implementation with a bounded, quantifier-free integer and Boolean grammar. Full delivery must also meet the supplied research minimum for quantified AST mutations under a separately reviewed bounded grammar. Reject unsupported constructs with an explicit reason. Quantified formulas require a separate reviewed implementation and acceptance suite before complete ingestion qualification. Unsupported input remains explicit during development; it cannot silently remove a required research capability. Parse, mutate, and solve inside a process with time, memory, input, and mutant-count limits. Timeout, parser failure, and solver `unknown` preserve an unresolved outcome. Serialize complete syntax trees and declarations once. Do not recover declarations by matching individual text lines.

Mutations record whether they contradict, weaken, strengthen, or preserve a source-grounded obligation. Only independently justified contradictions enter the kill-rate denominator. Report eligible, killed, survived, unresolved, equivalent, and excluded counts separately. No eligible mutations means unassessed mutation coverage. It does not mean the underlying claim is false. Evidence for omitted source facts requires source-derived tests; mutating an extraction cannot recover absent facts.

For prose, natural language inference (NLI) estimates entailment, contradiction, or insufficient evidence between text pairs. Check the original claim against its source before checking mutants. Numeric edits preserve units, signs, spans, and exact decimal values. Do not treat every changed number or modal word as a contradiction. Require one identified result per input, finite normalized probabilities, known labels, and a pinned calibrated model. Malformed batches, missing results, and domain mismatch block automatic acceptance. NLI remains statistical evidence. Even calibrated contradiction is not a formal proof.

Accepted knowledge records the evidence bundle and applicable policy. Quarantine records preserve rejection reasons and permit new revisions. Conflicting accepted claims remain visible with their contexts and unresolved disagreement. Source retraction or verifier invalidation marks dependent claims stale and removes them from trusted retrieval pending reassessment. Publication uses a transaction checking current source, policy, evidence, and revision versions. Database constraints enforce record consistency; they cannot establish that an external model verdict is true.

The pasted mutation implementation was rejected as a publication gate. Its self-consistency checks miss source omissions and can pass vacuous inputs.

### Retain provenance and corroborate every accepted claim

The ingestion flow is source capture, normalization, extraction, provenance, corroboration, verification, decision, publication, and later reassessment. Store a durable stage result and request key at every boundary. Upload and extraction stream bounded chunks; untrusted parsers and expensive evaluators run in isolated workers.

Provenance records source identity, content digest, version, retrieval time, authority, rights, spans, transformations, extractor, model, prompt, and evaluator configuration. Link claims to exact supporting and opposing evidence, derivations, assumptions, and review decisions. Preserve original bytes separately from normalized text. A digest identifies content; it cannot establish factual accuracy or source independence.

Corroboration checks whether additional evidence independently bears on the same scoped claim. Track copied publications, shared upstream sources, common extraction models, and repeated evidence so they cannot inflate agreement. Normalize subject, units, dates, jurisdiction, and applicability before comparing claims. Retain supporting, contradicting, and insufficient evidence with attribution and uncertainty. Missing independent evidence blocks policies that require it; a majority vote cannot substitute for corroboration.

Apply the source-grounded formal, mutation, and NLI checks below before transactional acceptance. Calibration policy defines which evidence can authorize which domain and what needs human review. Keep unresolved conflicts visible on the problem blackboard and outside trusted retrieval where policy requires. Source retraction, corrected evidence, or invalidated evaluation propagates through provenance links to claims, tasks, campaign decisions, and release evidence that relied on them.

### Follow the complete scratch-pad delivery flow

A feature begins with a native Titan specification requirement and a declared operation. OpenSpec records this repository proposal, not a required product workflow. Its schemas feed HTTP, MCP, typed clients, capability references, and scenario inputs. Tests use packaged CLI and SDK consumers against the real Docker service and PostgreSQL through the configured ingress. SDK means software development kit. Browser scenarios exercise the actual dashboard and documentation output. Model responses remain versioned stubs; no test launches paid inference.

Use a containerized reverse proxy for the same public routes that clients use. Retain the sibling's HTTP/1.1, HTTP/2, and HTTP/3 acceptance matrix for web and SDK consumers. These names identify negotiated HTTP protocol versions. MCP exercises its declared transport revisions separately. Verify certificate trust and negotiated protocols rather than silently falling back or calling private application ports. Test-only identities and certificates stay isolated from production configuration.

Keep unit, integration, and end-to-end tiers, shared factories, complete required coverage, installed-package checks, and negative cases. A shared recorder consumes asserted results; it does not replace assertions or turn a skipped case into a success. The full local Docker gate includes formal checks, API and MCP parity, SDK and CLI consumers, dashboard acceptance, documentation generation, site build, and documentation browser checks. Run each required phase once per complete verification attempt and preserve every phase result. Any required failure blocks release.

Copy the sibling's behavioral flow, not its SQLite test database, Podman operating assumptions, credentials, or engine socket access. A trusted host controller may orchestrate Docker. Product, executor, and document-rendering containers remain without privileged mode or a host Docker socket. Ordinary focused checks remain available during development but cannot certify a complete release.

### Observe every layer with OpenTelemetry

Instrument traces, metrics, and structured logs across public ingress, SDK, HTTP and MCP adapters, operation pipeline, PostgreSQL boundaries, queues, workers, harnesses, ingestion, verification, calibration, steering, configuration, and upgrades. A trace links the stages of an operation. Metrics measure rates, delays, resource use, and outcomes. Structured logs record diagnostic events with declared fields. Pin the TypeScript instrumentation and conventions and test them across the complete lifecycle.

Propagate checked trace context across network calls, committed queue envelopes, retries, and executor reports. Link asynchronous attempts rather than representing them as one uninterrupted request. Correlate scoped problem, workflow, operation, and attempt identifiers without putting unbounded identifiers into metric labels. Ignore telemetry context for authorization. Drop forbidden baggage and exclude credentials, document bodies, prompts, and private payloads from default attributes and logs.

Docker delivery includes an OpenTelemetry Collector and a queryable telemetry backend with retained local data. OTLP is the OpenTelemetry Protocol used to export signals. The collector receives, processes, and exports signals; a separate storage and query layer makes them inspectable. Select and qualify that backend before complete delivery; do not require a paid hosted account. Configure retention, sampling, bounded exporter queues, attribute limits, and access through the same settings registry.

Provide scoped trace, metric, and log panels inside Titan. Link them from KB ingestion, tasks, workflows, swarms, releases, incidents, and upgrade operations. Show queue delays, retry rates, stream lag, worker saturation, calibration drift, and collector health. A disconnected collector produces a visible degraded state and dropped or delayed signal counts. Sampled telemetry cannot replace authoritative audit events, provenance, proof reports, or acceptance evidence.

Test complete signal propagation through a real local collector and backend, including retries, export failures, sampling, cross-workspace access, and dashboard drill-down. The [steering and operations revision](research/steering-and-operations.md) records the primary telemetry references and remaining decisions.

### Put every capability and setting in the dashboard

Keep a complete control manifest derived from the service-operation and configuration registries. It maps every capability, operation, setting, and configuration field to a dashboard location, control, permission, browser case, and generated guide. A search and navigation index makes all entries discoverable. Missing mappings and unregistered configuration reads fail release. Inspect environment, startup arguments, configuration files, database overrides, and controller inputs so the registry cannot conceal hidden settings. A decorative button or a raw API link without a working control does not satisfy coverage.

Each setting declares its data type, help text, scope, default, permitted range, dependencies, source, desired value, effective value, and apply mode. Cover application, workspace, harness, model, workflow, swarm, knowledge, ingestion, calibration, stream, storage, identity, telemetry, retention, update, and deployment settings. Runtime, bootstrap, environment, restart-required, and controller-owned configuration all remain in the manifest. Do not hide difficult fields or require manual file edits for normal configuration changes.

Use guided schema-driven forms with field-specific editors where needed. Users preview dependent effects, save against an expected revision, and see validation errors beside the field. Permission checks govern who can change each scope. Secret controls show configured state and permit replacement or rotation without revealing stored bytes. Imported configuration follows identical checks and cannot expand authority.

Immediate settings apply through a checked transaction and report the active revision. Restart or deployment settings create a staged managed plan with explicit impact, authorization, checkpoint, and recovery behavior. A deployment controller applies that plan; the dashboard reconnects and verifies effective values afterward. Keep desired and effective revisions distinct when application fails. Record change history, prior values or secret references, actor, reason, and rollback outcome. Auth or ingress changes cannot lock out the installation without the declared recovery mechanism.

### Keep the rolling release current with controlled upgrades

Titan checks a configured trusted release feed on its own schedule and exposes check-now in the dashboard. Show current and available versions, release notes, compatibility, check time, and source health. An unreachable feed means unknown or stale status, not up to date. Tests use a controlled release feed and require no GitHub Actions or external release publication.

Automatic installation is disabled until an authorized user enables its policy. The dashboard controls channel, schedule, maintenance window, compatibility rules, approvals, and automatic-upgrade scope. A manual upgrade and an automatic upgrade use the same durable operation. Enabling the policy is recorded standing authority within that scope; discovery alone grants no installation authority. Revoking the policy stops further automatic admission without inventing cancellation of a running migration.

Before execution, verify trusted release metadata and signatures, exact artifact digests, host architecture, schema compatibility, required release evidence, disk capacity, backup, and recovery prerequisites. Pin the accepted plan to those artifacts. Never execute arbitrary commands supplied by a client or install by mutable latest tag alone. Check application, SDK, executor, configuration, and database version compatibility, including mixed-version operation during transition.

A restricted deployment controller performs approved upgrade and configuration plans outside ordinary service, executor, renderer, and verification containers. Those product containers retain their no-socket boundary. The controller has only the explicit installation authority needed for registered plans, not a general shell interface exposed through MCP. Its bootstrap, health, pending operations, and grants appear in dashboard configuration. An unavailable controller means a pending or failed apply, not a silently successful upgrade.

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

Expose scoped verification operations through the same HTTP and MCP registry: list declared properties, request checks, inspect status, retrieve reports, and retrieve counterexamples. These operations select approved repository check definitions. They do not accept arbitrary proof-tool commands or file paths. Checks run in resource-limited containers without provider secrets or host Docker access.

A report binds the repository revision, workflow or skill revision, generated code digest, service image, tool images, property set, configuration, assumptions, and result. Only the trusted verification runner can issue an attested result. An authored artifact cannot submit its own passing verdict. Publication and release gates reject stale, missing, failed, or unresolved required reports. Runtime API and MCP calls retain their contract checks even after proof gates pass.

A containerized local verification command runs proof checks, generated-code checks, database contracts, protocol tests, fake-harness campaigns, and generated documentation acceptance. It emits machine-readable reports and a readable summary. Tools and images are pinned; dependencies can be prepared before the offline run. GitHub Actions and paid model inference remain outside automated verification.

Model checking alone was rejected as a code-proof claim. Handwritten solver formulas detached from running code were rejected because they can prove a different implementation. Proving the entire monorepo was rejected as an unsupported claim; every report names its verified scope and remaining assumptions.

### Keep code fidelity through existing execution contracts

Reuse current runner behavior, backend contracts, file observations, candidate commitments, review rounds, and retained run evidence. Replace SQLite-bound persistence and process ownership before including reused packages in the v2 dependency graph. An executor associates every artifact with repository revision, retained candidate digest, command, exit status, environment, and producing identity. Changed code dependencies invalidate earlier checks before promotion. Shared live work remains an explicit cooperative mode with its existing limits. Isolated checkouts are available for unrelated assignments; publication rechecks their base and integration result. The coordinator never equates an accepted message with a successful build or authorized publication.

Service contract tests run against HTTP and MCP with scripted clients and fake harnesses. Storage integration tests run against real containerized PostgreSQL in every deployment mode. Recovery tests interrupt state transitions, duplicate delivery, revoke membership, expire leases, and reconnect observers. Solver examples use real bounded solver runs. Language integration tests use fixtures; live calibration is a separate authorized activity. No automated suite launches paid inference. Verification remains local; GitHub Actions are outside the authorized workflow.

Porting may be required by the selected runtime. Reuse contracts and retained behavior rather than requiring reuse of TypeScript source or discarding earlier evidence.

## Risks / Trade-offs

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
- PostgreSQL adds a required service → Orchestrate startup, migrations, persistence, and recovery through Docker Compose.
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
5. Add durable messages and a connected executor. Prove a restart without losing an acknowledged task.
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

- Which queryable telemetry backend and trusted signed release feed will be bundled, and how will restricted deployment-controller bootstrap work on each host? These are required delivery decisions.

- Which external npm visibility and release authorization policy should distribution use? The private local pipeline is mandatory.

- Which configured Dex connector or JWT issuer and hosted artifact store will each deployment use? Distributed authentication itself is mandatory.
- Which actual harness versions must the first compatibility matrix cover? Test current installed clients before selecting a protocol baseline.
- What workload, retention, recovery objective, and spending limits define hosted acceptance? No capacity or delivery-date claim is measured yet.
- Which claim domains, labeled cases, and human adjudicators can justify the first automatic ingestion policy?
- Which required dependency versions pass the complete TypeScript pipeline on both container architectures? Missing architecture evidence remains pending.
- Which Mac, Windows, and Linux hosts are available for real acceptance runs? Missing hosts remain pending release evidence.
