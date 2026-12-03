## ADDED Requirements

### Requirement: Workspace authority

The service SHALL bind each operation to an authenticated person or service identity, or the explicit isolated local owner identity, and its current workspace permissions.

#### Scenario: Authorized collaboration

- **WHEN** two members with catalog write permission create entries in their shared workspace
- **THEN** each entry records its author and both members can discover it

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
