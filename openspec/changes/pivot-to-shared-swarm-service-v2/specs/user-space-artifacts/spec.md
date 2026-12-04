## ADDED Requirements

### Requirement: User and project artifact spaces

Titan SHALL store artifacts in registered user or project spaces with separate access rules. An artifact is a saved file with indexed details. Local storage SHALL use explicit persistent folders. PostgreSQL SHALL retain ownership, scope, revision, file size, media type, checksum, storage location, and links to work or knowledge. A checksum identifies file contents. Titan SHALL NOT expose host paths as public file identifiers.

#### Scenario: Keep a user file across replacement

- **WHEN** an owner replaces Titan using the same user folder and database
- **THEN** the owner can download the same file revision with the same checksum

#### Scenario: Keep a project file private

- **WHEN** a caller without project access requests its file, index entry, preview, or event
- **THEN** Titan denies access without exposing its contents or private location

### Requirement: Local and S3 storage adapters

Titan SHALL include a local folder adapter and an optional S3-compatible adapter. S3 is an object storage API that addresses files by bucket and key. The remote adapter SHALL connect to separately managed endpoints, including configured MinIO and RustFS endpoints. The default installation SHALL still contain only Titan and PostgreSQL. Local use SHALL require no object storage service. Titan SHALL check the configured endpoint's required operations before enabling it.

#### Scenario: Use local storage without another service

- **WHEN** a user uploads a file in a default installation
- **THEN** Titan saves it in the authorized local root without starting or contacting an object storage service

#### Scenario: Check an external object store

- **WHEN** an owner enables a configured S3-compatible endpoint
- **THEN** Titan checks its required operations and records the endpoint version, checked contract, and result

#### Scenario: Refuse an incomplete adapter

- **WHEN** an endpoint lacks a required operation or rejects its configured credentials
- **THEN** Titan refuses activation and keeps the previous working storage settings

### Requirement: Bounded upload and download streams

Titan SHALL stream file uploads and downloads with bounded memory and concurrency. Transfers SHALL enforce scope, file size, storage quota, deadlines, cancellation, and checksums. Downloads SHALL provide byte ranges and conditional requests against an exact revision. An entity tag identifies that revision. Titan SHALL NOT assume an S3 entity tag is a content checksum. Partial uploads SHALL NOT appear as completed files. HTTP carries file bytes; MCP and SDK operations SHALL create and inspect authorized transfers without placing whole files in tool messages.

#### Scenario: Stream a file and read a range

- **WHEN** a client completes a checked upload and requests a byte range of that revision
- **THEN** Titan returns those exact bytes with range headers and the saved revision identity

#### Scenario: Cancel or exceed a limit

- **WHEN** a client cancels an upload or exceeds its size, time, or quota limit
- **THEN** Titan stops the transfer, releases capacity, and exposes no completed artifact

### Requirement: Recover interrupted file operations

Titan SHALL provide upload sessions with repeat-safe completion and cancellation. Multipart uploads SHALL resume from checked saved parts where the adapter permits them. Restart recovery SHALL reconcile pending uploads, completed files, index records, and interrupted deletion. A file SHALL become ready only after its bytes and checksum pass checks. Missing files SHALL remain visible as failures rather than successful downloads. Cleanup SHALL remove only owned abandoned data under the configured retention policy.

#### Scenario: Resume after interruption

- **WHEN** Titan restarts during a multipart upload and the client resumes its session
- **THEN** Titan checks saved parts and completes one indexed revision without duplicating it

#### Scenario: Lose bytes before completion

- **WHEN** a store loses an uploaded file before Titan marks its index record ready
- **THEN** Titan records the failure and refuses successful completion or trusted use of that file

### Requirement: Searchable artifact index

Titan SHALL provide paginated and filtered artifact lists, details, metadata edits, revision reads, and authorized deletion. Filters SHALL include scope, owner, project, name, media type, tags, creation time, transfer state, and linked work or knowledge. User metadata SHALL NOT change checked file facts. Search SHALL enforce access before returning results or counts. File upload alone SHALL NOT make its contents trusted knowledge. Requested ingestion SHALL retain the exact file revision and follow the existing source checks.

#### Scenario: Find files linked to a run

- **WHEN** an authorized caller filters files by project and linked run and follows its page cursor
- **THEN** Titan returns matching records without duplicates or files from another scope

#### Scenario: Reject changed access and unsafe ingestion

- **WHEN** a caller loses file access or requests trusted knowledge from an unchecked upload
- **THEN** Titan denies the read or keeps the proposed knowledge outside trusted results

### Requirement: Artifact controls across clients

The shared registry SHALL expose artifact and storage operations through API, OpenAPI, MCP, SDK, and built-in skills. The dashboard SHALL provide upload, download, progress, cancel, retry, search, filters, previews, revision details, links, and deletion controls. Previews SHALL escape active content and enforce file type and size limits. Server-sent events SHALL report transfer and index changes with scoped replay. Every storage setting SHALL have an authorized dashboard control and apply without restarting Titan. Settings SHALL include roots, endpoints, buckets, regions, key prefixes, secret references, limits, and retention. Saved revisions SHALL retain their original storage reference during a settings switch.

#### Scenario: Inspect a live transfer

- **WHEN** a user starts an upload through the dashboard and inspects it through MCP or SDK
- **THEN** each client shows the same transfer identity and committed state with scoped progress events

#### Scenario: Change a storage endpoint safely

- **WHEN** an owner applies a checked endpoint change while existing downloads remain active
- **THEN** Titan keeps those downloads and prior revisions readable without restarting its server process

### Requirement: Safe storage boundaries and recovery

Titan SHALL reject path traversal, symbolic link escapes, overlapping private mounts, and unapproved network destinations. Credentials and signed transfer links SHALL remain absent from logs, telemetry, generated guides, and public index fields. Signed links SHALL expire and bind scope, operation, and revision. Revoked access SHALL block new transfers. Already issued direct links SHALL have a disclosed expiry limit. Backup and restore SHALL check both file bytes and database records. Delete and retention operations SHALL respect active references and recorded recovery rules.

#### Scenario: Reject a path outside its root

- **WHEN** a file operation supplies a traversal path or a symbolic link outside its registered root
- **THEN** Titan refuses the operation without reading, writing, or deleting that target

#### Scenario: Restore a checked file backup

- **WHEN** an owner restores an artifact backup and its database records
- **THEN** Titan checks file checksums and scope before making revisions readable and reports any missing bytes

### Requirement: Checked storage delivery

Storage delivery SHALL include positive and negative API, MCP, SDK, and browser journeys for both adapters. S3 checks SHALL use isolated mocked servers and the installed SDK against pinned primary contracts. Reports SHALL distinguish contract checks from actual MinIO or RustFS execution. Tests SHALL cover interruption, retry, checksum failure, denied access, quota exhaustion, cleanup, and restore. OpenTelemetry SHALL record scoped transfer state, byte counts, latency, failures, and capacity without file contents or secrets. Passing journeys SHALL generate dashboard guides with commands, SDK examples, diagrams, and screenshots.

#### Scenario: Generate the checked storage guide

- **WHEN** the installed clients and dashboard pass the local and mocked S3 journeys
- **THEN** Titan generates the guide from those results and states that live provider use remains untested

#### Scenario: Reject contract drift or leaked details

- **WHEN** an adapter violates its pinned contract or a generated result includes credentials or private paths
- **THEN** the delivery check fails and publishes no storage guide or passing storage claim
