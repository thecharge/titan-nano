## ADDED Requirements

### Requirement: Built-in authoring operations

The service SHALL expose persona, skill, script, knowledge, and workflow authoring through its shared HTTP and MCP registry. Operations SHALL include create, get, list, search, update, delete, import, export, validate, dry-run, publish, and retire.

#### Scenario: Author entirely through MCP

- **WHEN** an authorized member creates and edits a skill, script, persona, knowledge entry, and workflow through MCP
- **THEN** all drafts persist with revision history without requiring access to server files

#### Scenario: Authoring without permission

- **WHEN** a read-only member attempts to publish a draft through either transport
- **THEN** the service rejects publication and preserves the draft

### Requirement: Structured workflow validation

The service SHALL check step contracts, dependency cycles, pinned references, declared authority, budgets, and acceptance checks before workflow publication. It SHALL report errors with field paths while allowing incomplete drafts to be saved.

#### Scenario: Validated draft

- **WHEN** an author validates a workflow whose pinned skill, persona, script, and knowledge dependencies resolve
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

The service SHALL publish only immutable skill, script, and workflow revisions whose schema, dependency, and required formal checks pass. Changing a draft SHALL invalidate reports bound to its earlier content.

#### Scenario: Published pinned workflow

- **WHEN** an owner publishes a validated workflow with current passing required reports
- **THEN** a campaign may pin that exact revision and rechecks current execution authority at admission

#### Scenario: Stale authoring report

- **WHEN** an author changes a skill, script, or workflow after verification
- **THEN** the earlier report cannot authorize publication of the changed revision

### Requirement: Portable definitions and retained history

The service SHALL import and export skills, scripts, and workflows through bounded versioned schemas without exporting credentials. Deletion or retirement SHALL prevent new discovery and dispatch while preserving authorized pinned history.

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

### Requirement: Complete script authoring

The same MCP and API SHALL provide script create, get, list, search, update, delete, import, export, validation, emulation, publication, retirement, and revision history. Each script SHALL declare its language, source files, entry point, inputs, outputs, toolchain needs, permissions, time limits, and resource limits. Scripts SHALL be catalog resources with their own identities and immutable revisions. Instructions SHALL NOT grant execution authority.

#### Scenario: Author scripts without installed toolchains

- **WHEN** an author saves scripts in shell, PowerShell, SQL, Rust, Python, TypeScript, C, C++, JavaScript, and MJS
- **THEN** each permitted draft saves with its language and source intact even when the server lacks its compiler or interpreter

#### Scenario: Refuse a script operation without permission

- **WHEN** a read-only member attempts to change or publish a script
- **THEN** both transports refuse the operation and preserve the current revision

### Requirement: Language profiles and execution readiness

Titan SHALL include language profiles for shell, PowerShell, SQL, Rust, Python, TypeScript, C, C++, JavaScript, and MJS. A profile defines file forms, syntax colors, checks, and execution needs. Users SHALL be able to add profiles through the extension contract. Authoring SHALL remain available when a profile or toolchain is missing. Execution SHALL check the selected executor platform, language version, dependencies, and current grants. Titan-owned implementation code SHALL remain TypeScript.

#### Scenario: Choose a compatible script executor

- **WHEN** a script needs a compiler absent from Titan but present on a permitted connected harness
- **THEN** Titan reports that difference and admits execution only on an executor that meets the pinned requirements

#### Scenario: Keep a draft when execution is unavailable

- **WHEN** a compiler, interpreter, database target, language profile, or required dependency is unavailable
- **THEN** the draft stays editable and exportable while execution reports the missing need without guessing success

### Requirement: Complete workflow step inputs

Workflow steps SHALL combine pinned personas, skills, scripts, scoped knowledge, typed inputs, and declared outputs. A step SHALL allow each resource required by its declared action. Script-only and human review steps SHALL NOT require a dummy skill. Titan SHALL resolve references, input bindings, permissions, and required checks before dispatch. Runs SHALL retain the exact revisions and resolved input history.

#### Scenario: Resolve a mixed workflow

- **WHEN** an author combines a persona-led skill step, a script step, a knowledge read, and a human review
- **THEN** the saved plan preserves each action and its typed inputs, output links, and exact resource revisions

#### Scenario: Reject a broken input binding

- **WHEN** a step references a missing revision, incompatible output type, cycle, or knowledge item without permission
- **THEN** validation identifies the field and blocks dispatch while preserving the editable draft

### Requirement: Serial and parallel workflow scheduling

Workflows SHALL declare serial steps, parallel groups, dependency joins, branch conditions, and concurrency limits. Each runnable step SHALL define deadlines, bounded retry attempts, backoff delays, and error policy. Backoff means waiting between attempts. Retry policy SHALL distinguish temporary failures, permanent failures, permission denial, and uncertain effects. Delays SHALL declare fixed or exponential growth, a cap, and any bounded random variation. Error policy SHALL state whether to stop, skip permitted work, retry, or run a declared recovery step. Titan SHALL retain each attempt, delay, failure, cancellation, and uncertain external effect across restarts.

#### Scenario: Run independent branches and join

- **WHEN** a workflow starts independent branches within its concurrency limit and then reaches their dependent join
- **THEN** Titan runs the permitted branches together and starts the join only when its required inputs and outcomes are ready

#### Scenario: Stop retries without hiding failure

- **WHEN** a script keeps failing until its retry limit or deadline is reached
- **THEN** Titan stops further attempts, records each delay and error, and applies the declared failure policy without reporting success

### Requirement: Workflow and script emulation

Titan SHALL provide planning without execution and a separate controlled emulation mode for workflows and scripts. Emulation SHALL use the same validated plan and scheduling rules with isolated files, mocked tools, and controlled time and randomness. Reports SHALL show which script languages actually ran and which actions were mocked. Missing tools SHALL produce an explicit unavailable result. Emulation SHALL NOT access private files, live databases, external services, paid models, or owner repositories without explicit scoped authority.

#### Scenario: Repeat an emulated run

- **WHEN** an owner emulates a workflow with parallel steps, a script failure, retries, knowledge inputs, and a review turn
- **THEN** Titan retains repeatable expected outcomes, assignments, errors, and timing under the declared fixture settings

#### Scenario: Refuse an emulation escape

- **WHEN** an emulated script attempts undeclared file access, a live database write, network access, or a child command outside its grant
- **THEN** Titan blocks the effect, records the failed check, and does not present the emulation as a live successful run

### Requirement: Formal checks bind workflow decisions

Workflow publication and execution SHALL require the declared formal reports for scheduling, task ownership, retry bounds, permissions, and accepted results. Reports SHALL identify the checked model, executable code, exact revisions, assumptions, and proof limits. A changed input SHALL invalidate affected reports. Tests, emulation, model agreement, and mutation scores SHALL NOT replace a required proof.

#### Scenario: Publish a checked workflow revision

- **WHEN** all required formal reports and affected runtime checks pass for the exact workflow and script revisions
- **THEN** Titan permits publication under current authority and records links to the reports

#### Scenario: Block a stale or failed formal result

- **WHEN** a required report is missing, unknown, disproved, or bound to an earlier revision
- **THEN** Titan blocks publication or acceptance and shows the missing proof or failing case

### Requirement: Versioned message and file templates

Titan SHALL provide template authoring, create, read, list, search, update, retirement, and history through the shared catalog. Templates SHALL declare typed fields and output formats. Render and preview operations SHALL return data without running expressions or sending messages. Workflows SHALL pin the exact template version.

#### Scenario: Author reusable messages

- **WHEN** a person authors Markdown templates for Slack messages, Jira comments, and email
- **THEN** the dashboard, API, MCP, and SDK retain the same versions and produce matching previews from the same field values

#### Scenario: Missing or active template input

- **WHEN** rendering lacks a required field or includes text that could execute code in a target view
- **THEN** Titan reports the field error or escapes the text under the declared output rules without executing or sending it

### Requirement: Script-only data recipe

Titan SHALL ship an editable workflow that runs SQL, then Python, then writes comma-, pipe-, and tab-separated files. These formats are CSV, PSV, and TSV. The recipe SHALL use real script steps without dummy skills. Each run SHALL retain pinned inputs, toolchain versions, output hashes, and row counts.

#### Scenario: Execute and inspect the recipe

- **WHEN** an authorized member runs the recipe with isolated test data and the required tools
- **THEN** its inspected steps show actual SQL and Python execution and correctly quoted CSV, PSV, and TSV outputs

#### Scenario: Missing tool or invalid data

- **WHEN** the recipe lacks Python or receives rows that violate its declared schema
- **THEN** Titan reports the unavailable tool or failed data check and does not mark downstream files as successful outputs
