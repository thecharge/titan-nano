## ADDED Requirements

### Requirement: Installed MCP client use

Delivery SHALL include installation and usage reports for Claude Code, Antigravity, Codex, OpenCode, and T3 Code. Each report SHALL identify the client version, configuration scope, transport, tool discovery, invocation results, and remaining gaps. Titan SHALL provide checked installation instructions so each client can discover Titan as an MCP server.

Reports SHALL distinguish configuration parsing, connection, tool discovery, scripted invocation, and model-selected invocation. A deterministic model fixture SHALL be labelled as a fixture. It SHALL NOT establish model quality or live provider acceptance. Tests SHALL isolate client settings and credentials from existing user profiles.

#### Scenario: Install all requested clients

- **WHEN** the installed Claude Code, Antigravity, Codex, OpenCode, and T3 Code clients receive the generated Titan configuration
- **THEN** each client registers Titan in its test profile and its report records actual connection and discovery results

#### Scenario: Model selects a Titan tool

- **WHEN** a client receives a tool request from its documented local model fixture
- **THEN** it invokes the discovered Titan tool and returns the checked result through the same client session

#### Scenario: Configuration without invocation

- **WHEN** client configuration parses but no tool invocation was observed
- **THEN** the report marks invocation untested and does not infer a usage pass

#### Scenario: Preserve existing client settings

- **WHEN** installation acceptance runs with isolated client profiles
- **THEN** existing client settings, login state, private knowledge, and unrelated MCP servers remain unchanged

### Requirement: Complete reference compliance inventory

Delivery SHALL inventory every scratch-pad capability and layer, Titan practice, monorepo rule, coding standard, and calibrated user requirement. Each item SHALL map to implementation, tests, evidence, and a passing or pending state without silent exclusions.

#### Scenario: Audit all reference layers

- **WHEN** a reviewer opens the compliance inventory
- **THEN** every reference item has an owner, acceptance condition, and evidence status for the complete product

#### Scenario: Unmapped reference capability

- **WHEN** a reference capability has no mapped implementation or acceptance evidence
- **THEN** the compliance gate fails rather than treating that capability as optional

### Requirement: Blocking engineering and formal practices

The local delivery pipeline SHALL enforce required ownership, types, boundaries, dependencies, formatting, secrets, hooks, tests, coverage, formal verification, and documentation rules. GitHub Actions and paid model inference SHALL NOT participate in automated verification.

#### Scenario: Complete local verification

- **WHEN** the prepared local pipeline runs for a release candidate
- **THEN** every required engineering, formal, test, SDK, and document phase produces retained results

#### Scenario: Bypassed required engineering gate

- **WHEN** a pipeline omits a required coding rule or disables its negative fixture
- **THEN** delivery fails despite passing feature demonstrations

### Requirement: Integrated complete user journeys

Acceptance SHALL exercise the entire specification-to-operations journey with people, local and remote harnesses, channels, blackboards, KB, catalogs, campaigns, evidence, SDK, and dashboard. Failure, concurrency, restart, upgrade, and rollback SHALL be included.

#### Scenario: Complete collaborative delivery and recovery

- **WHEN** a clean team installation completes a problem, ingests corroborated evidence, delivers its candidate, and resolves a linked incident
- **THEN** all service, SDK, browser, formal, recovery, and generated-document results remain traceable to that journey

#### Scenario: Passing isolated components only

- **WHEN** individual services pass but the combined multiplayer SDK and dashboard journey fails
- **THEN** whole-product acceptance remains failed rather than claiming delivery from component results

### Requirement: Fitness and deliverability report

Delivery SHALL include a full compliance, fit-for-purpose, fit-for-use, and deliverability report for the agreed scope. It SHALL distinguish specification, local tests, real host results, live qualification, remaining defects, and blocked release conditions.

#### Scenario: Review actual product fitness

- **WHEN** a reviewer reads the delivery report
- **THEN** each intended user journey and operational objective has evidence, limitations, and an explicit acceptance result

#### Scenario: Missing intended use evidence

- **WHEN** the service passes local stubs but a required actual host or user journey remains untested
- **THEN** the report preserves the missing result and cannot claim complete fitness or readiness

### Requirement: Complete steering and operations journey

Acceptance SHALL combine KB-guided steering, multiplayer recalibration, OpenTelemetry, every dashboard capability and configuration control, rolling discovery, and upgrade recovery in the complete SDK and browser flow. Passing isolated controls SHALL NOT substitute for this integrated result.

#### Scenario: Integrated control and upgrade journey

- **WHEN** a team recalibrates work, changes configuration, diagnoses telemetry, and upgrades Titan while harnesses have retained assignments
- **THEN** the SDK and dashboard retain consistent revisions, applied states, evidence, telemetry links, and recovered work across the service restart

#### Scenario: Dashboard loses upgrade state

- **WHEN** the service restarts during an upgrade and the dashboard cannot retrieve its operation or retained work state
- **THEN** complete acceptance fails despite individually passing setting and update checks

### Requirement: Titan mode for project development

Titan SHALL provide a checked connection skill and native reminders for each harness with a documented hook path. Enabled project sessions SHALL use Titan for the work operations it provides. An explicit user request to work without Titan SHALL take precedence. Disabling reminders SHALL take effect on the next hook call without restarting Titan. Installation SHALL preserve an explicit off setting and unrelated client settings.

The connection skill SHALL cover tool discovery, knowledge, personas, workflow selection, current assignments, checks, independent review, recovery, and delivery reporting. It SHALL identify missing capabilities. Skills and work catalogs SHALL remain in the same MCP. Stored content and hook reminders SHALL NOT grant authority or claim that work passed review.

#### Scenario: Enable Titan mode in a project

- **WHEN** a person installs Titan mode for a project and opens a checked harness session
- **THEN** the harness discovers Titan, reads its current skill guidance, and uses available work tools within its permissions

#### Scenario: User chooses work without Titan

- **WHEN** the person asks a harness to complete a request without Titan
- **THEN** the harness respects that choice and does not re-enable Titan mode or call Titan for that request

#### Scenario: Keep disabled mode after installation

- **WHEN** a person disables project reminders and repeats installation
- **THEN** the next hook stays silent and the saved mode remains off

#### Scenario: Keep reminders within the project

- **WHEN** a hook runs outside the selected project or after a Titan tool reply
- **THEN** it adds no Titan reminder and does not change the tool result

#### Scenario: Install OpenCode and T3 Code

- **WHEN** installation writes OpenCode or T3 Code settings in an isolated profile
- **THEN** the matching installed harness reads the settings and reports discovery and invocation results separately from file checks

### Requirement: Recorded harness hooks and connection skills

Titan SHALL retain scrubbed E2E snapshots for Codex, Claude Code, Antigravity, OpenCode, and T3 Code. Each snapshot SHALL cover installed settings, the connection skill, expected hook events, user opt-out, project boundaries, and repeated installation. The connection skill SHALL request current capability discovery before choosing operations. Reports SHALL distinguish scripted event fixtures, native configuration checks, loaded plugin checks, and live native sessions. Changed behavior SHALL fail snapshot comparisons. Passing tests SHALL generate the usage guide without paid model requests.

#### Scenario: Repeat expected harness behavior

- **WHEN** the installed connection and scripted hook journeys repeat for each declared harness
- **THEN** scrubbed results match reviewed snapshots without new model requests

#### Scenario: Respect user choice and project scope

- **WHEN** the user disables Titan mode or a hook event belongs to another project
- **THEN** the recorded hook reply contains no Titan reminder and repeated installation preserves opt-out

#### Scenario: Detect changed connection behavior

- **WHEN** a connection skill, installed setting, or hook result differs from the saved snapshot
- **THEN** the repeat check fails and requires review before the expected snapshot changes

#### Scenario: Report an unavailable native session

- **WHEN** a harness has only settings or scripted event fixtures
- **THEN** the generated guide names those limits and does not claim a tested live native session

### Requirement: Measured code quality and shared hook results

Commit and push hooks SHALL enforce formatting, spelling, dead code, bounded resources, code size, decision counts, and substantial duplicate code checks. Reports SHALL show measured counts and files that need refactoring. Formal checks and mutation tests SHALL remain blocking checks for their declared scope. Every exception SHALL name its reason and review owner.

The same code rules SHALL apply to product code, tests, and delivery scripts. A checked plan SHALL bind each required test layer to blocking commands and test files. Missing layers, commands, or files SHALL fail the plan check. Registered checks SHALL state their limits. An unchecked behavior SHALL remain a delivery gap.

Required layers SHALL include formatting, naming, nesting depth, performance, memory, integration, end-to-end, security, and knowledge checks. Security checks SHALL include static code checks and secret scans. The plan SHALL include mutation, behavior, property, chaos, fuzz, differential, metamorphic, and monkey tests. It SHALL also include requirements, falsification, crash recovery, formal proofs, regression, accessibility, and SQL checks. Generated guides SHALL explain each layer in plain words and retain its checked scope.

Commit preparation SHALL stage only its selected checked outputs before the snapshot checks start. Selected files with unstaged edits or links SHALL be refused. Failed preparation SHALL NOT produce a passing snapshot or include unrelated local files.

Passing hook results SHALL be reusable only for the same source tree, check scope, platform, architecture, tool versions, and unchanged checked dependencies. Results SHALL expire and use bounded private storage. A failed or missing result SHALL run checks again. Push SHALL still check outgoing secrets, policy, and commit messages after a cache hit.

#### Scenario: Reuse a passing staged check

- **WHEN** push checks a tree that passed the same checks in the same environment
- **THEN** it reuses the saved result and still scans secrets and checks commit metadata

#### Scenario: Reject an old or mismatched result

- **WHEN** a saved result is expired, damaged, for another tree, or for a different check scope or runtime
- **THEN** the hook runs the required checks and a failed run creates no passing result

#### Scenario: Block code quality regression

- **WHEN** a function exceeds the checked size or decision limit or repeats a substantial function body
- **THEN** the hook fails with locations and measured values so the author can refactor it

#### Scenario: Reject a missing test layer

- **WHEN** a required layer, command, or test file is absent from the checked plan
- **THEN** the hook fails before acceptance and names the incomplete plan

#### Scenario: Apply code rules to tests and scripts

- **WHEN** a test or delivery script exceeds the nesting limit or breaks a checked naming rule
- **THEN** the same blocking check reports its file and location without excluding that source

#### Scenario: Check formatted files before accepting a commit

- **WHEN** preparation formats selected staged files while an unrelated file has local edits
- **THEN** the snapshot checks the formatted staged contents and the unrelated edits stay outside the commit

### Requirement: Safe user reports

Titan SHALL expose report preparation through its MCP, API, SDK, and dashboard. It SHALL mask common sensitive values before it creates a bug or feature link. It SHALL show the draft and require user review before submission. It SHALL NOT read or attach local files, knowledge, settings, or logs by default. Security reports SHALL use a private route with no report text in a public link. An unavailable private route SHALL give safe next steps without requesting public security details.

#### Scenario: Review a masked bug report

- **WHEN** a user prepares a bug report with a local path, token, or email address
- **THEN** Titan masks these values and returns a draft with an explicit warning that review is still required

#### Scenario: Prepare a security report

- **WHEN** a user selects a security report
- **THEN** Titan returns a private reporting link without placing the title or report text in that link

#### Scenario: Refuse unsafe report input

- **WHEN** a caller sends unknown fields, oversized text, or lacks current access
- **THEN** Titan refuses the request without opening an issue or attaching private data

### Requirement: Dependency license checks

Delivery SHALL inventory direct and indirect runtime, build, and test dependencies against the locked installation. Checks SHALL retain actual license and notice text. Unknown terms, missing required text, and stale records SHALL block delivery. Every server, SDK, plugin, and image SHALL include the notices for its shipped components. Separate checks SHALL cover runtimes, database images, system packages, fonts, and external harness terms. A passing package check SHALL NOT be described as complete legal compliance.

#### Scenario: Keep third-party notices in installed packages

- **WHEN** delivery builds a server, SDK, plugin, or image
- **THEN** its checked files include the required license and notice text for shipped components

#### Scenario: Block unresolved terms

- **WHEN** an installed dependency has unknown terms or missing license text
- **THEN** the license check fails and lists the component and the missing review

#### Scenario: Reject stale license records

- **WHEN** dependency notices differ from the checked dependency graph and lock file
- **THEN** the delivery check fails until the records are regenerated and reviewed
