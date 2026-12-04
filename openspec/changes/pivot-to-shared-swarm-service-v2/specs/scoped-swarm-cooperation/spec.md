## ADDED Requirements

### Requirement: Workspace authority

The service SHALL bind each operation to an authenticated person or service identity, or the explicit isolated local owner identity, and its current workspace permissions.

#### Scenario: Authorized collaboration

- **WHEN** two members with catalog write permission create entries and grant each other access
- **THEN** each entry records its author and both members can discover the shared versions

#### Scenario: Revoked member

- **WHEN** a removed member attempts a new operation with an otherwise unexpired token
- **THEN** the service denies workspace access before reading or mutating protected data

### Requirement: Isolation across all read paths

The service SHALL apply workspace isolation to tools, search, artifacts, errors, caches, events, and direct resource reads.

#### Scenario: Scoped discovery

- **WHEN** a member lists tools and searches knowledge
- **THEN** results contain only operations and entries that member may access

#### Scenario: Foreign identifiers and replay

- **WHEN** a member requests another workspace's artifact or replays its event cursor
- **THEN** no protected content or existence detail is disclosed

### Requirement: Safe deployment boundaries

The service SHALL default local mode to loopback and require authenticated, encrypted access for hosted mode.

#### Scenario: Local owner

- **WHEN** the owner starts the default local service
- **THEN** it binds only to loopback and records the explicit local owner identity

#### Scenario: Unsafe remote startup

- **WHEN** a remote bind lacks configured identity verification or encrypted transport
- **THEN** startup fails before exposing protected operations

### Requirement: Delegated executor limits

The service SHALL bind executor grants to identity, workspace, repository, permitted tools, and expiry.

#### Scenario: Scoped assignment

- **WHEN** a registered executor claims work within its active grant
- **THEN** dispatch includes the pinned assignment and excludes provider credentials

#### Scenario: Grant revoked during work

- **WHEN** an executor's grant is revoked before its next service write
- **THEN** that write fails and the assignment records that local effects require reconciliation

### Requirement: Optional isolated local authentication

An isolated loopback owner installation SHALL permit normal use without authentication while retaining an explicit local identity. Enabling authentication SHALL preserve existing workspace authority and operation contracts.

A local Titan joining a network SHALL authenticate its federation link with a distinct service identity. Its loopback owner interface SHALL retain optional login without exporting unauthenticated owner access.

#### Scenario: Local use without login

- **WHEN** an owner starts the isolated local mode without an identity server or token
- **THEN** the native lifecycle works under the recorded local owner identity

#### Scenario: Unauthenticated distributed mode

- **WHEN** a configuration attempts network or distributed access with authentication disabled
- **THEN** startup fails rather than exporting the unauthenticated owner identity

### Requirement: Dex or checked JWT authentication

Distributed deployments SHALL use Dex or a thin JWT verification layer with checked issuer, audience, signature, expiry, allowed algorithms, and key rotation. Current workspace membership SHALL apply independently of token validity.

#### Scenario: Distributed authenticated team

- **WHEN** a valid token from the configured Dex or JWT issuer identifies a current member
- **THEN** the member can use granted operations and receives attributed audit events

#### Scenario: Wrong issuer or stale member

- **WHEN** a request has a valid signature but wrong issuer or revoked workspace membership
- **THEN** the service denies protected reads, writes, and streams

### Requirement: Private user spaces and separate projects

Titan SHALL provide private user spaces and separate projects within one server. Each item SHALL have explicit readers and writers. Sharing with people, teams, projects, or other Titan servers SHALL require a current grant. A project tag alone SHALL grant no access. Users SHALL manage these rules through MCP, API, SDK, streams, and dashboard controls.

#### Scenario: Private item by default

- **WHEN** a person creates knowledge, a skill, a persona, a script, a template, or a workflow without sharing it
- **THEN** another workspace member cannot read, search, edit, link, export, or discover that item

#### Scenario: Share a selected version

- **WHEN** an author shares a new version with one reader
- **THEN** that reader can read the shared version but cannot read earlier private versions

#### Scenario: Remove a reader

- **WHEN** an author removes a reader from the current version
- **THEN** direct reads, history, events, streams, cached replies, and linked-item reads stop exposing that item to that reader

#### Scenario: Separate projects for one user

- **WHEN** a user selects one project while using the same server for two projects
- **THEN** searches, runs, knowledge, files, activity, and default authoring use the selected project without copying grants from the other project

#### Scenario: Share between selected projects

- **WHEN** a project owner grants one item to a selected project or team
- **THEN** only current members of that audience gain the stated access and grant removal also takes effect during replay

#### Scenario: Prevent a hidden reference probe

- **WHEN** a user pins a private item without read access
- **THEN** authoring fails without disclosing whether the item exists or which versions it has

### Requirement: Scoped duplicate checks and safe merge

Titan SHALL detect exact duplicate items and objects within the caller's grants. Duplicate checks SHALL use stable content hashes and bounded work. A merge SHALL require a checked plan, current grants, saved versions, retained source links, and recoverable history. Semantic matches SHALL remain suggestions until reviewed. Triggers and automations SHALL reuse the same checks.

#### Scenario: Retry exact content

- **WHEN** the same author requests exact deduplication for matching content and sharing rules in one project
- **THEN** Titan reuses the active item without an extra revision or event and saves the request result

#### Scenario: Keep project copies apart

- **WHEN** matching text belongs to different private projects or has different readers
- **THEN** Titan does not silently merge it or expose a hidden match

#### Scenario: Review and undo a merge

- **WHEN** a user approves a checked merge and later restores its prior state
- **THEN** Titan retains original versions, source links, and an audit trail without breaking pinned references
