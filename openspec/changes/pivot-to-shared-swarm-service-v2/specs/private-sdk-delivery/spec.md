## ADDED Requirements

### Requirement: SDK from complete service contracts

The SDK SHALL derive from common service schemas and cover all declared lifecycle capabilities, async operations, errors, pagination, authentication modes, and streams. Installed SDK behavior SHALL match registered HTTP and MCP contracts.

#### Scenario: Installed SDK drives native lifecycle

- **WHEN** a clean consumer uses the generated SDK to specify, prioritize, collaborate, execute, and inspect evidence
- **THEN** results match equivalent permitted MCP operations and stream revisions

#### Scenario: SDK misses a capability

- **WHEN** a registered lifecycle operation has no tested SDK binding
- **THEN** contract coverage fails before release

### Requirement: Private local npm pipeline

A local private pipeline SHALL build, pack, scan, upload, install, and exercise the SDK through a private npm-compatible registry. The private registry SHALL run inside Titan with PostgreSQL storage and SHALL add no registry service or container. Acceptance SHALL use the actual package rather than workspace imports and retain package integrity and source provenance.

#### Scenario: Clean private registry consumer

- **WHEN** the local pipeline installs the packed SDK into a clean consumer through the private registry
- **THEN** the consumer completes real ingress and streaming scenarios with recorded package integrity

#### Scenario: Secret inside SDK package

- **WHEN** the packed package or generated guide includes a seeded registry credential
- **THEN** secret checks block package promotion and exclude unsafe output from delivery

### Requirement: Verified package promotion

External npm publication SHALL require explicit visibility, credentials, version, and release authorization. Promotion SHALL use the exact verified tarball, and no GitHub Actions SHALL be required.

#### Scenario: Promote a qualified package

- **WHEN** an authorized release selects the verified SDK artifact and destination policy
- **THEN** the pipeline checks that its digest and retained acceptance match before publication

#### Scenario: Unapproved external publication

- **WHEN** private local acceptance passes without an external publication authorization
- **THEN** no external npm upload occurs and the release report distinguishes private acceptance from publication
