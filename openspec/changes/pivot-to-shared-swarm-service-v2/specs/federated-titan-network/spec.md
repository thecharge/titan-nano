## ADDED Requirements

### Requirement: Independent local and hosted membership

Titan SHALL let independent local and hosted installations join a network through an invitation and explicit admission. Each installation SHALL retain its identity, storage, private work, and ability to leave. A hosted Titan SHALL also be able to join another hosted Titan network.

#### Scenario: Local Titan joins hosted network

- **WHEN** an owner admits a local Titan to a hosted network
- **THEN** the local Titan retains its private workspace and can discover granted network work

#### Scenario: Hosted Titans join one organization

- **WHEN** two hosted Titans accept a common network agreement
- **THEN** both retain separate installations and exchange work under the recorded agreement

### Requirement: Authenticated federation links

Every network link SHALL use encrypted transport, checked service identity, current grants, key rotation, and revocation. A local Titan SHALL permit an outbound link without exposing its loopback owner interface. Unauthenticated local use SHALL NOT grant network authority.

#### Scenario: Local owner uses authenticated link

- **WHEN** a local owner keeps loopback login disabled and configures a valid network identity
- **THEN** the outbound link joins under that identity without exposing unauthenticated owner access

#### Scenario: Revoked installation reconnects

- **WHEN** a removed installation reconnects with an otherwise valid token
- **THEN** the network denies discovery, graph reads, task claims, and writes

### Requirement: Explicit organization hierarchy

Titan SHALL record networks, parent memberships, delegated scopes, and a designated hosted coordinator for each shared authority domain. Higher organization authority SHALL take priority over member decisions within the admitted scope. Delegation SHALL NOT exceed member grants or private resource ownership.

#### Scenario: Organization steers member work

- **WHEN** a permitted organization coordinator changes a shared task priority assigned through a member Titan
- **THEN** the member records and applies the current directive at its declared checkpoint

#### Scenario: Parent requests private resource

- **WHEN** a parent requests a private repository outside its member grant
- **THEN** the member denies access despite the parent priority and records the denial

### Requirement: Unambiguous shared authority

Each shared problem, graph projection, and budget SHALL name its owning authority and current authority term. A term SHALL identify one authority generation. Hosted peers SHALL agree the owner before shared mutation. Concurrent memberships SHALL NOT create competing owners or cyclic authority delegation.

#### Scenario: Hosted peers agree shared owner

- **WHEN** hosted peers create a shared problem under one approved owning authority
- **THEN** both route acceptance and budget decisions to that authority with its current term

#### Scenario: Conflicting hierarchy or owners

- **WHEN** a join or parent-change request creates a cycle or assigns another owner to an existing shared domain
- **THEN** Titan rejects the change without replacing the current authority

### Requirement: Fenced coordinator succession

A replicated coordinator SHALL commit authority changes through its declared quorum protocol and fence obsolete terms at shared writes. A quorum SHALL mean the required agreeing voters. Member laptops SHALL NOT become voters or replacement coordinators merely by joining. Priority SHALL NOT bypass consensus safety.

#### Scenario: Coordinator changes safely

- **WHEN** the configured voters commit a successor after coordinator failure
- **THEN** members resume shared commits only under the new authority term

#### Scenario: Partitioned former coordinator writes

- **WHEN** an isolated former coordinator submits acceptance after a successor term commits
- **THEN** the authoritative store rejects its obsolete term without creating a second accepted result

### Requirement: Provenance preserving graph exchange

Titan SHALL export only explicitly shared graph projections, meaning selected nodes, edges, and permitted evidence. Exchanges SHALL retain origin, stable identity, revisions, source spans, derivations, rights, and trust state. A receiver SHALL check signed contributor attribution and content digests or quarantine unverifiable lineage. It SHALL apply its own ingestion gates. Repeated copies SHALL NOT count as independent corroboration.

#### Scenario: Graph contribution retains origin

- **WHEN** a local Titan contributes a permitted claim and evidence through two hosted Titans
- **THEN** the receivers retain one source lineage and their own explicit acceptance decisions

#### Scenario: Private graph dependency

- **WHEN** a shared node refers to evidence outside the export grant
- **THEN** the projection excludes protected evidence and does not invent a verified replacement

### Requirement: Resumable graph synchronization

Titan SHALL synchronize permitted changes through bounded durable events, origin identifiers, revision checks, cursors, and snapshots. Duplicate or reordered delivery SHALL preserve one applied contribution. Concurrent incompatible edits SHALL retain a dispute. Scope and schema checks SHALL run before applying data.

#### Scenario: Reconnect resumes graph exchange

- **WHEN** a member reconnects after duplicate events and an expired cursor
- **THEN** it obtains a permitted snapshot and resumes without duplicate nodes or missing accepted changes

#### Scenario: Conflicting graph revisions

- **WHEN** two installations submit incompatible changes against the same shared revision
- **THEN** the owner retains both proposed revisions and reports a conflict without silent overwrite

### Requirement: Retraction and sharing withdrawal

Titan SHALL propagate source retractions, revoked sharing, deletion markers, and affected evidence invalidation to current subscribers. Receivers SHALL exclude invalidated records from trusted use and retain required audit evidence. Receivers SHALL apply received invalidation before accepting later dependent results. Disconnected copies SHALL expose stale status. Propagation status SHALL distinguish local invalidation from confirmed remote application. Titan SHALL NOT claim remote bytes were erased without confirmation.

#### Scenario: Source retraction crosses networks

- **WHEN** a hosted peer receives an origin retraction for evidence it uses
- **THEN** the peer invalidates affected claims, approvals, and dependent work before trusted reuse

#### Scenario: Disconnected revoked copy returns

- **WHEN** a disconnected member reconnects after its sharing grant was removed
- **THEN** it receives no protected replay and its retained copy cannot authorize renewed trusted network use

### Requirement: Cross Titan work and arbitration

Titan SHALL exchange pinned demands, turns, assignments, messages, evidence, calibration records, and steering through scoped durable contracts. The owning authority SHALL issue fenced leases and budget reservations and arbitrate shared acceptance. Member contribution SHALL NOT imply acceptance, publication, or independent review.

#### Scenario: Mixed installations complete shared work

- **WHEN** local and hosted Titans perform granted turns for one shared problem
- **THEN** the owner retains contributions, independent challenges, budget settlement, and its final evidence-bound decision

#### Scenario: Remote result outlives assignment

- **WHEN** a member submits a result after reassignment or acceptance-policy revision
- **THEN** the owner retains the contribution but rejects stale acceptance and duplicate budget settlement

### Requirement: Partition and offline boundaries

A disconnected Titan SHALL continue permitted private work and retain bounded pending contributions. It SHALL NOT create new shared commitments without current authority. Cached shared data and previously delegated work SHALL obey expiry and offline policy. Reconnect SHALL reconcile uncertain effects before replay or reassignment.

#### Scenario: Local private work continues offline

- **WHEN** a local Titan loses its network link while private tasks remain permitted
- **THEN** private work continues and network views show their last confirmed revision and pending contributions

#### Scenario: No quorum for shared authority

- **WHEN** the owning coordinator cannot obtain its required quorum
- **THEN** shared acceptance and new reservations stop while members retain evidence without promoting themselves

### Requirement: Controlled network lifecycle

Titan SHALL provide invitation, preview, admission, capability negotiation, suspension, leave, removal, key rotation, and authority transfer. Transfers SHALL drain affected work and retain grants, evidence, and ownership history. Incompatible members SHALL be rejected or use an explicitly tested restricted mode.

#### Scenario: Member leaves with active work

- **WHEN** a member requests departure while holding shared assignments
- **THEN** Titan reconciles leases and effects, preserves source attribution, and revokes further access

#### Scenario: Incompatible member attempts transfer

- **WHEN** a member with an unsupported contract requests authority transfer
- **THEN** Titan rejects activation and keeps the existing authority and readable evidence

### Requirement: Complete network delivery evidence

The same MCP, API, installed SDK, and dashboard SHALL expose every network operation, policy, topology, graph exchange, and work state. OpenTelemetry SHALL trace permitted cross-installation activity. Delivery SHALL include formal models, failed variants, Docker journeys, generated guides, actual host results, and measured scaling.

#### Scenario: Complete organization journey

- **WHEN** packaged clients and people operate local and hosted Titans through nested organization membership, graph exchange, work, failover, and recovery
- **THEN** retained checks cover authorized results, telemetry, browser controls, and generated documentation

#### Scenario: Missing partition or host evidence

- **WHEN** release evidence omits a required partition, malicious peer, retraction, or host acceptance case
- **THEN** the fitness report marks the missing evidence pending and blocks network qualification
