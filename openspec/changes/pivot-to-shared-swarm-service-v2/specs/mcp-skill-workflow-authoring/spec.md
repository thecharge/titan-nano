## ADDED Requirements

### Requirement: Built-in authoring operations

The service SHALL expose skill and workflow authoring through its shared HTTP and MCP registry. Operations SHALL include create, get, list, search, update, delete, import, export, validate, dry-run, publish, and retire.

#### Scenario: Author entirely through MCP

- **WHEN** an authorized member creates and edits a skill and workflow through MCP
- **THEN** both drafts persist with revision history without requiring access to server files

#### Scenario: Authoring without permission

- **WHEN** a read-only member attempts to publish a draft through either transport
- **THEN** the service rejects publication and preserves the draft

### Requirement: Structured workflow validation

The service SHALL check step contracts, dependency cycles, pinned references, declared authority, budgets, and acceptance checks before workflow publication. It SHALL report errors with field paths while allowing incomplete drafts to be saved.

#### Scenario: Validated draft

- **WHEN** an author validates a workflow whose pinned skill and persona dependencies resolve
- **THEN** the service returns its resolved plan and required verification properties

#### Scenario: Cyclic dependency

- **WHEN** a draft makes its build step depend on its own review and that review depend on the build
- **THEN** validation reports the cycle and prevents publication without deleting the draft

### Requirement: Dry-run without execution

The service SHALL offer dry-run planning that resolves dependencies and reports required permissions and budget without dispatching work.

#### Scenario: Inspect planned authority

- **WHEN** an owner dry-runs a workflow requesting repository writes
- **THEN** the result lists those requests without changing files, invoking models, or reserving spending

#### Scenario: Imported executable instruction

- **WHEN** an imported skill instructs dry-run to execute a shell command
- **THEN** dry-run treats it as data and performs no command execution

### Requirement: Proof-bound publication

The service SHALL publish only immutable skill and workflow revisions whose schema, dependency, and required formal checks pass. Changing a draft SHALL invalidate reports bound to its earlier content.

#### Scenario: Published pinned workflow

- **WHEN** an owner publishes a validated workflow with current passing required reports
- **THEN** a campaign may pin that exact revision and rechecks current execution authority at admission

#### Scenario: Stale authoring report

- **WHEN** an author changes a skill or workflow after verification
- **THEN** the earlier report cannot authorize publication of the changed revision

### Requirement: Portable definitions and retained history

The service SHALL import and export skills and workflows through bounded versioned schemas without exporting credentials. Deletion or retirement SHALL prevent new discovery and dispatch while preserving authorized pinned history.

#### Scenario: Portable export

- **WHEN** an owner exports a workflow and its declared dependency references
- **THEN** the result can be checked for import into another workspace without containing credentials or granting permissions

#### Scenario: Retired dependency

- **WHEN** an owner retires a skill required by a workflow
- **THEN** existing run evidence remains readable but a new dispatch fails dependency admission

### Requirement: Skills within the MCP service

The same MCP service SHALL provide skill discovery, retrieval, file reads, and the complete authoring lifecycle in local and hosted modes. Normal use SHALL require neither a separate skill service nor a filesystem installation.

#### Scenario: Skill use from a fresh client

- **WHEN** an authorized client connects to the configured MCP endpoint without installed skill files
- **THEN** it discovers and reads a permitted skill revision and can author a draft using that same endpoint

#### Scenario: Client without native skills extension

- **WHEN** a client does not negotiate the tested native skills extension
- **THEN** ordinary MCP tools provide the same authorized skill revisions and files without requiring another service

### Requirement: Skills from the operation registry

The service SHALL generate operation skill guidance from the same registered contracts used by HTTP, MCP tools, and documentation. Authored skills SHALL use the same MCP catalog and SHALL NOT replace registered schemas or permissions.

#### Scenario: Registered operation changes

- **WHEN** an operation changes its input schema or required grant
- **THEN** generated MCP skill guidance changes with it and stale guidance fails the release check

#### Scenario: Authored skill changes authority

- **WHEN** an authored skill claims that an operation accepts an unregistered field or grants an extra permission
- **THEN** the service rejects that request under the registered contract and the skill cannot override it

### Requirement: Scoped skill discovery and reads

All skill discovery and read paths SHALL enforce current workspace and identity grants, including extension requests, ordinary tools, and cached responses.

#### Scenario: Equivalent skill read paths

- **WHEN** a permitted client reads a pinned skill through the native extension and ordinary MCP tools
- **THEN** both return the same authorized revision, files, and digest

#### Scenario: Revoked cached skill

- **WHEN** a member loses access after a skill response was cached
- **THEN** later discovery and reads disclose no protected names or content through either MCP path
