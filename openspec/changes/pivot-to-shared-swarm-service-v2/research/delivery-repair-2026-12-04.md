# Delivery repair record

## Current result

Titan v2 is incomplete. This repair does not establish full product delivery.

Work remains on `review/titan-v2`. Main has not received these changes. No commit, push, paid model call, or GitHub Actions run occurred.

Reader: a developer reviewing the repair. Purpose: show what changed, what passed, and what still blocks delivery.

## Fixed checks

The full TypeScript check initially reported 390 errors. Biome, the code checker, reported 276 errors. These came from delivery scripts that still called removed v1 code.

The replacements use the rebuilt server, installed SDK, MCP, dashboard, and installation tests. SDK means software development kit. MCP means Model Context Protocol.

The test command now runs coverage checks after tests. Invalid file selectors and flags that disable coverage fail before starting tests.

Package checks run installed consumers and then the release gate. Passing consumer tests cannot hide unfinished release work.

Removed unused code settings that named deleted entry points. Added the actual browser bundle entry point to the source checks. Removed unused dependency pins. No broad source exclusion was added.

The documentation check now reads tracked plugin commands instead of an ignored empty v1 skills folder. It checked 104 documents with zero findings.

Historical source links now point to retained revisions. The changes preserve their original claims and limits.

## Fixed activity cleanup

An activity export failure stopped cleanup after the trace provider. Logs and metrics did not receive shutdown requests.

Titan now tries all three providers before reporting their errors. It also tries every provider when saving queued activity records.

The failure tests close a separate connection to the same test database. They do not stop PostgreSQL or alter another workspace.

Both successful and failed work produce three recorded export failures. About reports that attention is needed while its normal database check stays ready. Shutdown reports an AggregateError after attempting all providers.

SDK tests also check incomplete responses. Calls and event streams abort at their configured deadline. Complete responses still succeed.

## Checked task

Task 29.1 covers About, its dashboard page, access checks, and basic health results.

The About tests passed 16 cases with 58 assertions on Linux and Bun 1.3.10. Tests covered HTTP, MCP, SDK, browser layouts, failed database access, failed activity exports, and revoked callers.

The test file is `testing/e2e/server/about.test.ts`. Its shared failure fixture is `testing/factories/lifecycle.ts`.

The three scenarios for task 29.1 are marked implemented. This does not close installation, distributed identity, or full operations work.

## Verification limits

The full run passed 538 tests across 42 files, with 1,246 assertions, in 142.66 seconds. It used Linux and Bun 1.3.10.

The command then failed its coverage gate. It reported 42 findings across 95 source files. This is not a successful full verification run.

The backlog records two completed tasks out of 222. The three About scenarios are implemented. The other acceptance scenarios remain open.

The package registry check passed 25 tests across three files. The release gate then failed because acceptance work remained open.

The standards checks passed TypeScript, Biome, schema ownership, package rules, spelling, and document links. Passing checks establish only the rules they test.

The local test command does not establish network isolation. Full offline container qualification remains open. Browser and command subprocess coverage also needs work.

Package guides remain missing. Generated guide previews stay under the documentation review folder. Full document checks still block publication.

The backlog still includes executable workflows, scripts, templates, ingestion checks, multiplayer, federation, formal proofs, adapters, updates, backups, and Helm acceptance. No requirement was removed.

## Package guides and shutdown repair

The missing package README gate is now clear. Eleven package guides come from a registered end-to-end producer. Each guide states the package's public contract and current limits.

The producer starts the real command server with PostgreSQL. It writes a skill through the SDK and reads that revision through MCP. It checks dashboard and OpenAPI responses and stored telemetry. Each generated guide also opens through the dashboard documentation route. The guide tests passed eleven cases with 143 assertions.

The staged delivery run passed 575 tests across 46 files with zero test failures. It ran for 199.09 seconds on Linux with Bun 1.3.10. The full command still failed coverage. The coverage check reported 44 findings across 99 product source files. Some CLI and browser sources run in separate processes and were absent from the parent coverage report. Other lines and functions also remain uncovered. No source was excluded and no coverage rule was lowered.

Review found a shutdown defect. An activity shutdown error could prevent the CLI from closing its database connection. Shutdown now attempts the server, activity providers, and database before reporting collected errors. Signal callbacks report failure without an unhandled rejected promise. Real resource tests check normal shutdown and failures in either or both earlier steps. Shutdown and installed lifecycle checks passed sixteen tests with 79 assertions.

Four additional API and MCP checks passed. They refuse a persona or workflow requested as a skill. They also refuse malformed JSON and check that saved catalog records remain unchanged.

These repairs do not complete the v2 requirements. The single change still has 223 tasks, with two accepted as complete. Workflow execution, checked ingestion, multiplayer, federation, plugins, and updates remain open. No commit, push, main promotion, or GitHub Actions run occurred during this repair.

## Dashboard review and repairs

The owner rejected the dashboard component quality. Inspection confirmed that the shared blog palette did not establish the required interface quality. The page gave large amounts of space to record identifiers, repeated notices, and a second create form. Existing browser checks proved selected actions, not complete dashboard acceptance. Shared component coverage, reviewed visual baselines, and the missing product screens remain open.

This repair makes catalog cards show titles, versions, and state first. Record IDs and content checks stay in expandable details. The selected card has a visible marker and current-page link. Creating another draft stays collapsed while viewing an item. The build notice and connection details can expand without dominating the page. Desktop navigation stays open and follows scrolling. Narrow navigation starts collapsed behind Menu and preserves keyboard closing and focus return. The blog palette remains in place.

Browser checks exercise the actual PostgreSQL-backed server. They check selected state, hidden record details, reopening details, and narrow menu behavior. Accessibility checks cover nine page, theme, and width combinations and detect injected unnamed buttons and poor contrast. Positive and negative cases retain stale-edit, revoked-access, markup, picker, and stream checks. The final affected run passed 43 tests, zero failures, and 221 assertions across three files in 63.56 seconds.

Screenshot review found that catalog captures could run before browser code became ready. The catalog journey now waits after navigation and saves. Its rerun passed 20 tests, zero failures, and 86 assertions in 17.33 seconds. Wide and narrow screenshots were recaptured and inspected. Guide generation uses the passing catalog journey and updated source input.

TypeScript, changed-source Biome, flat tests, spelling, and targeted document formatting passed. Spelling checked 608 files with zero issues. The plain-language check passed the edited guide input with zero findings. No whole-product test run or full coverage pass is claimed by this repair. The earlier coverage failure remains unresolved. The preview process was not restarted. Changes stay local on the review branch; no commit, push, Actions run, or production change occurred.

## Dashboard resource checks

The owner questioned concurrency, overflow, CPU, memory, and full v2 progress. The owned-source promise check passed and found no direct Promise.all or Promise.allSettled calls. That does not prove bounded work or complete performance. Inspection found synchronous highlighting on every input and overlapping asynchronous diagram renders.

JSON highlighting now runs with the delayed preview update. Oversized source keeps plain text and a visible preview limit. Diagram rendering permits one active node and one waiting node. New waiting work replaces stale waiting work. Detached waiting nodes do not render. This is a bounded latest-preview policy, not a general product concurrency proof.

Added testing/e2e/server/dashboard-performance.test.ts, its browser factory, and the dashboard-performance guide producer. Four cases issue 60 rapid inputs in skill and workflow editors at wide and narrow widths. Two oversized cases check preview refusal. Reports record browser task time, retained heap after garbage collection, DOM growth, elapsed time, browser version, and platform. They live under .titan-delivery/performance. The initial limits are provisional regression budgets, not accepted product performance targets.

Final performance and guide run: five tests passed, zero failed, 28 assertions, 9.12 seconds. The generated guide renders its diagram and highlighted report-reading example in Chrome. Final browser task times ranged from 0.021605 to 0.188931 seconds. Maximum retained heap growth was 6189672 bytes and maximum DOM growth was 168 nodes. No tested page had horizontal overflow. Existing interaction checks and initial performance cases passed 17 tests with zero failures and 112 assertions in 35.15 seconds. The guide browser check first found no highlighted token in the shell-only example; a useful TypeScript report-reading example corrected it.

TypeScript, changed-source Biome, direct-promise policy, flat tests, unused-code checks, spelling, and owned links passed. Spelling checked 612 files with zero findings. Plain language checked the new guide input with zero findings. No whole-product performance pass is claimed. Peak browser memory, server resources, long sessions, large workspaces, concurrent users, sustained stream load, cold loading, and cross-platform results remain open. No before-and-after performance comparison was run.

The current v2 change still has two accepted tasks out of 231. Most product capabilities remain unfinished, beyond the last failed coverage gate. This repair is local and staged for review. No commit, push, main promotion, Actions, paid call, new persistent service, or preview restart occurred. Next work remains full feature implementation and measured release acceptance, not further cosmetic task closure.

## Product README authoring and commit checks

The owner requires a product README with checked quick start guides, daily use, recovery limits, and full guide links. The authored source is documentation/inputs/project-readme.md. Root and package pages remain registered end-to-end outputs. The new docs:hydrate command refreshes twelve README pages after checking their inputs. It refuses unstaged input or output changes. Failed scenario runs restore earlier README files.

The pre-commit hook refreshes the pages before staged snapshot checks. It stages the declared README outputs. The strict hook policy rejects missing or reordered jobs and disabled output staging. Documentation-only snapshots now run the README and package guide scenarios too. Complete document checks still govern publication.

The product page now explains current uses, installation, startup, API calls, client setup, editing, and links to full guides. A guide reference check caught the wrong SDK guide name and now rejects unknown names. End-to-end tests exercise API calls, SDK use, MCP discovery, browser layout, and diagrams. The first refresh caught a narrow-screen test that tried to click navigation before opening Menu. The test now opens Menu before selecting Documentation.

The public refresh command passed 25 tests, zero failures, and 174 assertions in 5.70 seconds. Unit checks passed twelve tests, zero failures, and 24 assertions. These cover repeat refresh, failures, thrown runner errors, unstaged changes, mandatory hook jobs, and both snapshot scopes. TypeScript, Biome, flat tests, promise limits, asynchronous file access, and unused-code checks passed. Spelling checked 617 files with zero issues. Owned links passed. The plain-language check passed five edited documents with zero findings. Strict OpenSpec validation passed. Scenario ownership has zero errors for 27 capabilities, 193 requirements, 416 scenarios, and 233 tasks.

The same OpenSpec change now names product README contents, safe commit refresh, and runtime documentation authoring. Its eight new scenarios remain pending. Repository tooling does not complete runtime authoring through MCP, API, SDK, streams, and dashboard. That capability still requires implementation, permission checks, version checks, and publication controls. The product README states this limit. No full v2 or complete writing-standard acceptance is claimed.

The full staged check ran snapshot 67503b3c5f5befcdf31bf54bade9077b1a2ed114. All pretest checks and 25 README scenarios passed. The full suite then found authoring assertions that read JSON highlighting before its delayed refresh. The browser fixture now waits for highlighted text to match the editor. Its affected suite passed fourteen tests, zero failures, and 80 assertions in 17.83 seconds. TypeScript, Biome, and flat tests passed after that correction. The full snapshot suite was not repeated after this test correction.

The complete gate failed. Coverage reported 43 findings across 102 product sources. Missing CLI and browser measurements and uncovered code remain unresolved. No source was excluded and no threshold was reduced. The required runtime documentation authoring also remains missing. Two tasks are accepted out of 233. Changes are staged locally for review; there is no commit, push, main promotion, Actions run, paid call, or preview restart.

## OpenCode, feature switches, API versions, and retries

The owner asked for OpenCode adaptation, feature switches, API versions, and recovery from failures. This repair stays in the same OpenSpec change. It adds four requirements and fifteen scenarios. The change now has 237 tasks. Two tasks are accepted; the new tasks remain pending.

Workspace owners can switch catalog changes, skill discovery, and event reads on or off. The switches take effect without restarting Titan. They use the saved settings revision, request key, and history. Earlier clients that send only the three numeric settings retain saved switches. API, MCP, SDK, and dashboard calls use the same checks. Settings remain available when a switch is off. Turning off event reads closes an active stream at its next checked read. Saved records remain in PostgreSQL. Work already in progress can finish.

The API now has paths under /api/v1/. Responses include X-Titan-API-Version. Unsupported versions fail before dispatch. Earlier unversioned paths remain aliases and have deprecated entries in OpenAPI. The SDK uses version 1 paths and rejects another advertised version for calls and event streams. This does not establish a complete release compatibility policy.

The SDK retries temporary network failures and HTTP 429, 502, 503, and 504 responses. It permits one to five attempts. One deadline covers the complete call. A retry retains the checked request body and request key. Cancellation stops retry waits. Delays grow with a random offset and a five-second limit. Longer Retry-After values return the failure instead of retrying early. This includes values too large for a finite number. Streams require explicit reconnection with a saved cursor.

OpenCode now has client-config output as well as scoped client-install. The checked installed version is 1.15.13. Its version 1 settings differ from newer OpenCode settings. Local connections disable OAuth. Hosted configuration leaves native authentication available. The installation checks use temporary profiles and no paid model call. Full work assignment, execution, and recovery through OpenCode remain unfinished. The new specification keeps those requirements pending.

The final focused run passed 59 tests with zero failures and 183 assertions in 17.14 seconds. It checked the API, MCP, SDK, browser controls, stream shutdown, retry cancellation, and version mismatches. It also checked committed writes with one or two lost replies. Each saved one record at revision one. The guide renders highlighted code and a Mermaid diagram in Chrome. The first stream test expected a request error; the stream correctly returned its existing STREAM_CLOSED frame. The corrected test passed.

An earlier affected run passed all installed SDK checks under Bun and Node, including standalone declarations. It also passed OpenCode configuration output checks. That combined run failed only the stream assertion corrected above. The isolated OpenCode installation and hook run passed three tests with zero failures and fourteen assertions. The README refresh passed 25 tests with zero failures and 174 assertions in 5.73 seconds.

TypeScript, Biome, promise limits, unused-code checks, spelling, scenario ownership, and strict OpenSpec checks passed. Spelling checked 623 files with zero findings. Scenario ownership checked 27 capabilities, 197 requirements, and 431 scenarios with zero errors. The full staged gate checked snapshot bee98ba837f59a5fda85ddb912458db09027f4fb. All 637 tests passed with zero failures and 1712 assertions in 211.57 seconds. The gate failed coverage, with 47 findings across 103 product sources. Missing CLI and browser measurements and uncovered code remain. No source was excluded and no limit was lowered.

This repair does not complete v2. Workflow recovery, circuit breakers, backups, federation, full OpenCode work execution, and complete configuration controls remain unfinished. No commit, push, main promotion, Actions run, paid call, or preview restart occurred.

The coverage review led to a real socket test. It exposed a retry bug in pinned Bun 1.3.10. A closed connection raises an Error with a connection reset code, rather than a TypeError. The SDK now checks known temporary socket codes as well. The test passes after one or two dropped connections. Three failed attempts stop the call. Current [Bun fetch documentation](https://bun.sh/docs/runtime/networking/fetch) describes socket error codes. The pinned runtime result determined this repair.

New unit checks also inspect local and hosted OpenCode configuration in the main test process. They check the installer command, local authentication setting, and retained hosted authentication. This closes a measurement gap left by command subprocess tests. The complete coverage gate remains unresolved. The full suite was not repeated after the socket fix; final affected results follow below.

The final affected run passed 57 tests, zero failures, and 127 assertions in 10.65 seconds. It includes the socket recovery cases, OpenCode configuration, real service controls, and installed SDK consumers under Bun and Node. TypeScript, whole-source Biome, flat tests, promise limits, and unused-code checks passed after the repair. Changes remain local on review/titan-v2. No full coverage pass, commit, push, or preview update is claimed.

## Automation requirements and acceptance plan

The owner added automations as a required product capability. Automations must cover script invocation, workflow starts, harness wake and job signals, integration events, email actions, summaries, and cadence. Separate schedule records must provide authoring, cron previews, time zones, enable, disable, and tests. The same Titan server owns these capabilities with PostgreSQL state. No additional scheduler service, worker service, host cron task, or container is introduced.

The existing change now includes native-automations. Its specification adds sixteen requirements and 64 scenarios. Tasks 33.1 through 33.16 cover implementation and acceptance. All remain pending. Proposal, design, development rules, shared OpenSpec context, and scenario ownership now include this scope. Earlier requirements and accepted tasks remain intact. The change has 28 capabilities, 213 requirements, 495 scenarios, and 253 tasks. Two tasks remain accepted.

The design separates automation definitions, activation state, schedules, signal receipts, runs, and effect receipts. It retains pinned action revisions, current grants, durable admission, duplicate protection, and bounded recovery. A connected harness receives, acknowledges, claims, and completes a job through the shared work protocol. Notification delivery cannot establish completed work. Lost external replies require reconciliation before a possible duplicate effect.

The authored acceptance plan is research/automation-journeys.md in this change. It covers actual isolated script execution, schedule cadence, mocked email, summaries, harness wake and completion, disable, restart, backup, and failed effects. It requires installed clients, browser interaction, scoped telemetry, formal reports, and E2E-generated guides with code, diagrams, and screenshots. It is an input plan, not generated documentation or a passing test result. No guide producer is registered without executable scenarios.

The current runtime has no automation catalog, schedule service, or automation executor. Shared script execution, workflow execution, and complete harness assignments also remain unfinished. This update records the complete requirement and dependency order. It does not claim that those functions now work. The connected Titan MCP exposes legacy operations and lacks the v2 about and catalog tools. No legacy tool was used to claim v2 task progress.

Strict OpenSpec and scenario ownership checks passed. The plain-language checker checked six edited documents with zero findings. Documentation checks checked 106 files with zero findings. These are specification and document checks; no automation runtime or E2E test ran. The earlier product coverage failure remains unresolved. Changes remain local on review/titan-v2, without a commit, push, Actions run, paid call, live message, or preview restart.

## Capability discovery and recorded harness checks

The owner requested capability discovery and recorded hook and skill checks for each harness. The current repair adds GET /capabilities, the capabilities.list API operation, and the capabilities_list MCP tool. The typed SDK uses the same schemas. The dashboard About page lists the same registered operations. Discovery includes versions, contract URLs, descriptions, current role access, feature switches, and stream availability. Search and pagination are bounded. Current grants and switches apply without restarting Titan. The shared operation guard applies the role rules shown by discovery. Planned operations do not appear as working tools.

The connection skill and hook reminder now request capability discovery before choosing operations. Each declared harness has scrubbed installation and hook snapshots. A separate scripted MCP session creates, lists, and reads a skill against the real server and PostgreSQL. Its snapshot includes the shared operation contract hash. Changed schemas fail repeat comparisons. The test uses no paid model requests and sends no live messages.

These are scripted event and protocol fixtures. They do not prove native hook delivery or model choice. Native configuration checks ran for Codex, Claude Code, Antigravity, and OpenCode. OpenCode also loaded its generated plugin and checked its hook functions. T3 Code remains a settings fixture without a running native session. Snapshot capture precedes native inspection because Claude and OpenCode change temporary profiles during inspection. This preserves the installer output and excludes generated profile identifiers.

The first staged check rejected control flow inside a new test. The test now uses a shared factory; the flat-test check passed after this repair. TypeScript and Biome passed. The plain-language checker checked seven edited documents with zero findings. Strict OpenSpec and scenario ownership checks passed. The same change now has 28 capabilities, 215 requirements, 503 scenarios, and 255 tasks. Tasks 34.1 and 34.2 remain pending until their required acceptance checks pass. The README refresh passed 25 tests, zero failures, and 174 assertions in 5.77 seconds. The focused harness run passed twelve tests with zero failures and 116 assertions in 51.01 seconds. Five hook snapshots matched and five new skill protocol snapshots were recorded. The complete staged check is running for snapshot 7daaabc022894b2067e98fe2436fdd4c4855044d. Its final result must be recorded before reporting delivery.

New guide inputs are registered with passing E2E producers for discovery and harness installation. Generated output remains staged until the complete documentation gate passes. No commit, push, main promotion, Actions run, paid call, or preview restart occurred. The earlier full coverage failure and broader v2 implementation gaps remain open.

The first complete staged run found two About failures and the existing coverage gaps. An extra role check prevented About from returning its database failure report. The guard now adds checks only for restricted operations; ordinary reads retain their existing current-access checks. The corrected About and discovery run passed 43 tests, zero failures, and 138 assertions in 6.70 seconds. Installed SDK consumers now also call capability discovery under Bun and Node. Their standalone type check includes the discovery input and output contracts. The final complete staged check is running for snapshot 86f55c2306a648cea10dfb7b8b693810388c774d.

The final staged run completed for snapshot 86f55c2306a648cea10dfb7b8b693810388c774d. All 669 tests passed with zero failures, ten checked snapshots, and 1825 assertions in 218.99 seconds. Installed Bun and Node consumers called discovery. Standalone SDK declarations passed. Desktop and mobile browser checks passed, including the discovery list and existing accessibility checks. Native client fixtures, event streams, settings, installation, and dashboard mutation checks passed.

The required gate still failed coverage: 44 findings across 106 product source files. Missing measurements include server CLI files and browser modules. Other files retain uncovered lines and functions. No coverage rule was lowered or bypassed. All earlier policy, format, type, schema, package, link, specification, and documentation checks passed in this run. The report is a later documentation-only update; it does not change the tested source.

Discovery and harness guide output remains in the ignored documentation stage. The same OpenSpec change retains both new acceptance tasks as pending. This work remains local and staged on review/titan-v2, without a commit or push. The existing preview was not restarted. Its process does not yet include this repair. Full v2 delivery, live native hook sessions, and a running T3 Code session remain unverified. Next: repair coverage measurements and uncovered behavior, rerun the required gate, and continue the pending v2 runtime work.

Final diff review found trailing spaces emitted by Bun for multiline snapshot strings. The test factory now records those strings as arrays of lines before comparison. The snapshot data keeps every line. No output fields or checks were removed. The refresh run passed twelve tests with zero failures and 116 assertions in 48.65 seconds. TypeScript and the flat-test check passed after this test-only change. A normal repeat run is checking the ten saved snapshots without refreshing them. The full source result above precedes this snapshot presentation change; product code is unchanged.

The normal repeat passed twelve tests with zero failures, ten matching snapshots, and 116 assertions in 47.29 seconds. No snapshots were refreshed in that repeat. Biome passed across 319 source and test files. The final diff check found no whitespace errors after the snapshot repair. All repair files and the delivery record are staged. There are no unstaged or untracked repair files. The full coverage gate remains failed; no commit, push, or preview restart occurred.

## Private items and safer repeated checks

New catalog items are now private to their first author. This applies to knowledge, skills, personas, and workflows. A workspace role alone grants no item access. Authors can name readers in each saved version. Read checks cover direct reads, lists, search, events, and pinned references. Both the requested and current versions must grant access. Only the first author can edit or archive an item. Activity queries now return only the caller's records.

Project IDs are item tags and search filters in this batch. The dashboard starts a new draft in the selected tag. These changes do not complete project membership, current-project execution, team grants, or cross-project sharing. Full private tenancy remains open.

Exact deduplication is an optional create setting. It compares full content, including project tags and readers, within the first author's items. An advisory lock serializes matching imports. Returning an existing item saves the request result without another version or event. Private items owned by other users cannot be reused or disclosed. Semantic matching and reversible merges remain open.

The dashboard adds named project and reader fields and an exact-copy checkbox. Browser tests saved these controls and rejected duplicate readers and invalid project IDs. The generated private-item guide includes a diagram, SDK example, and screenshot. It stays staged while the full documentation gate remains open.

The hook cache now uses checked receipts instead of empty tree markers. Receipts bind the tree, scope, platform, architecture, Bun and Node versions, and executable path. The source tree binds tool pins and policy. Existing dependency checks still check the lock and installed package versions before reuse. This does not hash every installed dependency byte or qualify every environment variable. Receipts expire after one day. The cache uses at most 256 slots, private files, atomic writes, and the common Git directory. Collisions cause a fresh check. Secret scans and commit metadata checks still run on cache hits. Failed checks save no passing receipt.

The new code quality hook measures function statements and decision points. It also finds substantial matching token sequences in function bodies. Project limits are 50 statements, 20 decision points, and 80 tokens for duplicate checks. These are project policy values. They are not limits from a language standard. Two existing functions exceeded the decision limit and were split. The resulting scan measured 109 product files and 482 functions. Its largest function had 29 statements and its highest decision count was 19. It found no substantial duplicate function bodies.

Existing formatting, spelling, dead code, schema, package, resource, and coverage checks remain in place. No check was disabled. New quality fixtures passed allowed and rejected cases. Cache fixtures reject missing, damaged, expired, future, mismatched-scope, and mismatched-runtime receipts. A real successful commit-to-push reuse remains unqualified while the full coverage gate fails.

The same OpenSpec change now has 28 capabilities, 220 requirements, 520 scenarios, and 263 tasks. The new requirements cover private user and project spaces, exact copies, reviewed merges, a dead letter queue, saved cause chains, and hook reuse. A dead letter queue stores jobs that cannot be retried automatically. These requirements remain pending. The server still lacks workflow and automation execution, durable failed-job recovery, recursive trigger guards, complete formal proofs, and broad mutation coverage. The existing workflow ordering check rejects a cycle in saved steps. It does not prove runtime loop safety.

Focused verification passed 44 tests across four files with 85 assertions. A later browser run passed 13 tests with 56 assertions. The harness update passed 12 tests with 116 assertions. Review of the snapshot changes found only five contract hashes changed for the new schemas. The full staged gate must be rerun and its result recorded below. No commit, push, Actions run, paid request, or preview restart occurred.

The first full run found narrow-screen overflow and two outdated SDK input fixtures. The form controls now shrink within their columns. The SDK fixtures include the new empty project filter. No width, accessibility, or request checks were removed. The focused SDK run passed 22 tests. Four browser editing cases passed with 36 assertions after the layout repair.

The final staged check completed for tree 40a72a969bda2b0df5a11daded1dcaa4919a5380. Source and document checks passed. The required coverage check still failed with 44 findings across 109 product source files. Missing measurements include browser modules and server command files. Other sources retain uncovered lines and functions. This is a failed delivery gate. No passing full-check receipt, commit, or push was created.

A later private-item run passed all 19 tests with zero failures and 64 assertions in 7.16 seconds. It used real PostgreSQL and browser interaction. It refreshed the staged guide and screenshot after the layout repair. The screenshot was inspected with the privacy editor expanded. This focused result does not replace the failed full gate.

Changes remain staged locally on review/titan-v2. The existing dashboard preview was not restarted. Full v2 delivery remains incomplete. Next work includes actual project membership and grants, shared editing, reviewed merges, and object deduplication. Failed-job recovery, runtime loop limits, full formal checks, broad mutation tests, and coverage repairs also remain open.

## Installed use and saved workflow tasks

The server now has saved harness task runs. MCP, HTTP, SDK, and dashboard controls start a pinned workflow, read and list runs, claim ready tasks, report results, cancel work, and replay events. The server keeps claims, attempts, outputs, and history in PostgreSQL. There is no separate worker.

Each claim has a person, harness session, token, deadline, and run version. Current workspace and input access are checked again on reads and changes. A participant list cannot grant access to private inputs. Removed access closes later stream delivery. Competing claims cannot overwrite each other. Failed work allows three attempts. Exhausted work remains visible. Reports await review; they do not grant release approval.

Runs have limits for steps, inputs, participants, active work, claim time, total time, saved size, and history. The list excludes unreadable runs before applying its page limit. This prevents a revoked earlier record from hiding a later readable record. These limits are implementation bounds, not measured scale claims.

A checked preview archive was built and installed in private local state. The installed server exposed 23 MCP tools. Codex used its MCP tools to author a skill, persona, workflow, and run. It claimed the implementation step and saved its work report. It then claimed verification and saved a failed full-suite result. The failed task returned to the queue and retained its earlier report.

Manual server replacement kept the same PostgreSQL records and private state. After replacement, the saved run had version five and five history entries. The doctor command reported that the server, database, and activity checks were ready. The dashboard served the run, generated workflow guide, test results, and screenshot. This checks manual replacement and recovery. It does not check automatic rolling upgrades.

The initial focused run passed 35 tests with zero failures and 34 assertions. It covered current access, stream closure, competing claims, claim expiry, cancellation, retry limits, active work bounds, and desktop and mobile dashboard use. The harness installation check passed 12 tests with 116 assertions. Its reviewed snapshots include the seven new operations and current skill guidance.

The complete local test run passed 737 tests and failed four tests, with 1,912 assertions in 246.97 seconds. The four discovery fixtures still expected the earlier tool registry. They were updated to include the new run tools. The discovery cases then passed. Two new pagination cases also passed after correcting a fixture parameter type. The full coverage check still failed with 44 findings across 116 source files. It reports both missing measurements and uncovered behavior. No check was reduced or bypassed.

Source mutation checks killed eight renderer mutations and five claim and access mutations. These checks cover named defects only. They are not a formal proof or complete mutation coverage. The workflow guide includes a diagram, SDK example, screenshot, current limits, and generated test results. It remains staged until the complete documentation gate passes.

Complete project membership, registered executors, script execution, scheduling, independent review, safe effect recovery, federation, full formal checks, and automatic upgrades remain unfinished. The installed preview is not full v2 delivery. No new acceptance task was closed. No commit, push, main promotion, or GitHub Actions run was made.

## Installed guides and the next complete check

The complete staged check for tree `5dbb165e9c273d897e6b92c80c61edd2833a1039` passed all 743 tests with zero failures. It checked ten snapshots and 1946 assertions in 250.53 seconds. Coverage still failed with 46 findings across 116 product source files. No passing delivery receipt was created. Command and browser process measurements remain missing, and other paths remain uncovered. No coverage rule was changed.

Actual installed use found a documentation defect. Guides depended on the repository being the working folder. The preview package now carries checked guide inputs, generated pages, receipts, and registered screenshots in `documentation.json`. Both the server installation and its harness plugin include that file. Serving checks the saved source, output, and image hashes. A bounded cache reloads when the file changes. An explicit documentation root still selects that root.

Packaging rejects linked files and linked parent folders outside the selected root. A root folder alias remains usable. Only registered guide files and images are copied. Local state, knowledge, and unrelated folders are excluded. Stale or missing guide records remain unavailable; packaging does not declare them checked. Archive and file limits remain enforced. The total extracted size limit now allows the server bundle and its bounded documentation file.

The focused package, installation, archive, and documentation run passed 38 tests, zero failures, and 78 assertions in 16.18 seconds. A further negative archive test rejected an unknown image name. Installed server and plugin cases removed their source documentation before reading guides. Changed inputs, pages, images, and private path links were tested. These are local preview checks, not signed release or automatic upgrade checks.

The current installed server started from `/tmp`. It serves the workflow and installation guides, their test results, and the workflow screenshot. Its 23 MCP tools remain available. The saved development run retained revision five and its history after replacement. The replacement was manual. Automatic rolling updates remain unfinished.

Two further recovery cases passed under pinned Bun 1.3.10. Owner and participant claims each expired three times without a report. A further claim marked the task failed, cleared its token and deadline, and retained five history records. Late reports were refused. These cases do not prove external script effect recovery.

The product page and catalog guide now describe saved harness tasks and their limits. Independent review, script execution, and complete orchestration remain open. No acceptance task was closed. This batch remains local on `review/titan-v2`. Full staged verification must run again after the package changes. No commit, push, main promotion, or Actions run occurred.

The next complete staged check finished for tree `d0eb4db7546b5658153c89ee726be49e5b8f43a9`. All 759 tests passed across 59 files. It checked ten snapshots and 1961 assertions in 260.25 seconds. The required coverage check failed with 50 findings across 119 product source files. The portable documentation paths add coverage gaps because their installed tests run in separate processes. Other uncovered paths remain. No measurement was invented, and no required source was excluded.

Before tests, the staged type, schema, lint, formatting, spelling, unused code, quality, package, specification, link, and document checks passed. The staged README scenarios passed 25 tests and 174 assertions. This is a failed full delivery check, despite passing tests. The final report update follows that tested snapshot.

The installed dashboard was also checked at widths of 1440 and 320 pixels. Neither check found a page error, horizontal overflow, or an Axe accessibility finding. These checks cover the saved workflow run page, not every user interaction. Screenshots remain in private local test output. Doctor reported ready database and activity checks. The current manual installation includes the refreshed product guide and runs from `/tmp`. MCP reads found 23 tools and the saved run at revision five with five history records.

Titan stores the latest check summary as draft knowledge through its own MCP. The failed verification report remains in run history. This does not constitute independent review. Automatic updates, full formal verification, script execution, and complete multiplayer delivery remain open. No commit, push, main promotion, or Actions run occurred.

## Report drafts, license checks, and installation limits

The shared registry now exposes `support.prepare` through HTTP, MCP, SDK, and the About page. It prepares a bug or feature draft for the repository's GitHub form. It masks common credentials, private keys, URLs, local paths, email addresses, and numeric network addresses. Quoted credential fields are checked too. Masking cannot find every secret. The user must review the draft and submit it. Titan does not send files, settings, logs, knowledge, or an issue.

Security reports return only the private reporting link, with no title or report text in the link. The security policy now forbids public security details. Private reporting availability on GitHub remains unverified. The generated report guide includes API and SDK examples, a diagram, test results, and wide and narrow screenshots. Browser cases found no page error, horizontal overflow, or measured accessibility violation at widths of 320 and 1440 pixels.

The first complete test run passed 785 tests and failed five harness snapshots across 61 files. It checked 2043 assertions in 269.18 seconds. The five differences were the added report tool and its schema hash. Only those snapshot fields were changed. The affected report, license, and harness cases then passed 44 tests and ten snapshots, with 212 assertions in 52.49 seconds. Installed npm SDK consumers passed ten tests, including report calls under Bun and Node. Four license command cases passed, including refused unknown arguments. Final source type checks passed.

The required staged gate for tree `1215338731c8c7f86d67072db9cee428bf6d648c` passed its source and package checks. It then failed the license check with 41 unresolved findings. Some terms need review. Some packages lack license text or declared terms. The check does not label all these packages unlawful or closed source. The policy was not widened to hide findings. No passing delivery receipt was created.

The new bounded license scan reads direct and indirect installed dependencies. It covers runtime, build, and test packages. Runtime notices retain the license text and a lock file hash. Line endings and trailing spaces are normalized. Server archives, installations, plugins, and SDK packages now carry the license and notice files. The container copy rules include them and the checked guide bundle. Container build checks refuse missing inputs. The license commands have checked help text and a generated guide. Runtime, PostgreSQL image, system package, font, and external harness reviews remain open. Package checks do not establish full legal compliance.

A fresh `bun run test` completed after these repairs. Its required coverage check failed with 52 findings across 126 product source files. These include missing browser and command measurements, plus uncovered lines and functions. The captured final output omitted the test totals because it was truncated. This report does not infer a complete passing test count from that output. No coverage rule, source list, or hook was weakened.

The current manual installation runs outside the repository folder and exposes 24 MCP tools. Its report tool masked a synthetic credential and returned `published: false`. Its generated report guide loaded with a checked receipt. The saved development run retained revision five. A later claim attempt was refused and did not change it. The latest check results were saved as draft knowledge, not as accepted evidence or a completed run.

Mac Docker installation is not ready for acceptance. The current server binds to loopback inside its container. A normal published Docker port cannot reach that address. Changing the container copy rules does not fix that network gap. The checked host is Linux on x86-64. Its Docker CLI reports a Podman server. This is not Docker Engine, Mac, Windows, or multi-machine qualification. Distributed access and complete many-harness work remain unfinished.

The same OpenSpec change now has 266 tasks, with two accepted tasks. The added report and license tasks remain pending. Full v2, formal verification, automatic updates, and complete installation qualification remain open. No commit, push, main promotion, external issue, paid call, or GitHub Actions run occurred.

## Script, API, and MCP component correction

The owner requires components beyond provider API adapters. Components include scripts and external MCP servers over HTTP or standard input and output. The same Titan service must expose their settings, discovery, routing, streams, and inspection. The existing change now records this scope and the complete generated-guide requirement. The old research text that proposed separate Docker workers has been corrected.

This revision adds versioned component drafts to the existing PostgreSQL catalog. It reuses owner and reader grants, request keys, saved versions, title search, pagination, archive, and catalog events. Named dashboard controls edit connection type, URLs, programs, arguments, script language, code, limits, settings, and route names. Missing programs and languages do not block saving. Secret IDs remain unresolved draft references. Saving starts no process and contacts no server.

The component tests cover all four connection types through HTTP, MCP, SDK, and SSE. Browser cases cover all four forms at 320 and 1440 CSS pixels. The focused final authoring run passed 24 tests with 145 assertions. The earlier rendering and authoring run passed 46 tests with 161 assertions. Installed npm SDK consumers passed component authoring under Bun and Node. These are authoring results, not routing or execution acceptance.

The first browser runs found a missing accessible name, narrow overflow, a route preview without keyboard focus, and hidden fields made visible by CSS. The later focused run passed the visibility, overflow, and measured accessibility checks after fixes. Large full-page screenshots also exceeded the existing portable-documentation limit. The producer now captures configuration sections without raising that limit. The new guide refuses generation unless every required authoring, refusal, grant, and browser case passes.

Live component discovery, route input and output contracts, token separation, secret lookup, execution boundaries, cancellation, and recovery remain unfinished. Tools, resources, prompts, protocol changes, health, hot configuration, and complete adapter lifecycle still need implementation and acceptance. No task in section 37 is marked complete. Mac, Windows, many-machine cooperation, and full v2 delivery remain unqualified.

The fresh full run passed 827 tests and failed one mutation-command test across 63 files in 285.60 seconds. Its required coverage check reported 54 gaps across 130 product source files. The mutation test used an old image-name search after image names gained digits. The corrected target passed its focused command test. All 13 selected mutations were killed. This later result does not turn the full run into a passing run.

The staged gate reported 41 unresolved dependency license findings. No coverage rule, archive limit, hook, or license rule was weakened. Full delivery remains blocked.

The checked server preview was built, packed, and installed in a new local folder. Only the task-owned preview process was replaced. Its PostgreSQL state was retained. The installed server passed MCP about and discovery calls. It saved and read four synthetic component drafts through MCP. The component dashboard and generated guide returned HTTP 200 on port 7734. Draft knowledge revision five records these results. This was a manual preview replacement, not an automatic update test. No external component was contacted or executed.

## Delivery review and stream recovery repair

The owner clarified that defects must be fixed before delivery and push. The implementation remains on `review/titan-v2`. The current change has 274 tasks and two accepted tasks. Pending tasks include partly implemented work. Their acceptance status does not mean that no code exists.

| Area                  | Present in the checked implementation                                                   | Still missing for the agreed delivery                                                                      |
| --------------------- | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Server and database   | One TypeScript server and PostgreSQL; shared operation registry                         | Complete hosted access and qualified container networking                                                  |
| Library               | Scoped draft knowledge, skills, personas, workflows, components, scripts, and templates | Complete script lifecycle, template workflow bindings, document authoring, and trusted knowledge admission |
| Component connections | Draft API, script, HTTP MCP, and local MCP settings                                     | Live discovery, dispatch, execution, secret lookup, and complete recovery                                  |
| Work                  | Saved pinned workflows, harness claims, expiry, retry limits, reports, and history      | Task execution, schedules, automations, team agreement, channels, and arbitration                          |
| Knowledge checks      | Draft records and saved source references                                               | Full ingestion, independent source checks, calibrated text checks, and formal mutation gates               |
| People and projects   | Current membership and scoped read checks                                               | Complete user and project management, invitations, distributed login, and sharing controls                 |
| Multiple Titans       | Requirements and ownership maps                                                         | Network membership, shared authority, graph exchange, and partition recovery                               |
| Operations            | Startup, basic health, workspace settings, and activity records                         | Complete backups, restore, rollback, rolling updates, and PostgreSQL upgrades                              |
| Files                 | Declared user and project storage requirements                                          | Upload, download, object adapters, indexing, and complete storage controls                                 |
| Integrations          | Draft configuration and provider requirements                                           | Working GitHub, GitLab, Jira, and Slack adapters and their mocked contract journeys                        |
| Verification          | Tests, selected source mutations, and blocking quality checks                           | Complete owned coverage, executable proofs, checked coordination models, and license findings              |
| Dashboard and guides  | Catalog forms, run views, settings, activity, and staged checked guides                 | Every required capability page and complete generated delivery documentation                               |
| Installation          | Checked Linux local previews and installed SDK consumers                                | Actual Mac and Windows qualification, Kubernetes acceptance, and complete many-harness use                 |

The SDK now has `watchEvents()` for bounded event reconnection. It retains the last delivered sequence across connections and filters repeated events. It sends that sequence in the request body and `Last-Event-ID` header. Existing `events()` remains a single-connection reader. Both use the same event contracts and access checks.

The watcher reuses checked retry delays, random variation, attempt limits, cancellation, and a total deadline. It stops on denied access, invalid responses, or exhausted attempts. It does not save application progress after the caller stops. It does not establish retention-gap recovery, uninterrupted service, or exactly-once application effects.

The focused combined SDK run passed 45 tests with 49 assertions. A later focused run added the total deadline case. Installed npm consumers passed reconnect and repeated-event cases under Bun and Node. Real PostgreSQL retained events while the tests replaced the Titan server. Four new source mutations removed replay, access, exhaustion, or cursor guards. Each caused assertion failures after its unchanged test baseline passed. The public mutation command passed with nine assertions and now checks 17 selected mutations.

The stream behavior follows the [server-sent event cursor rules](https://html.spec.whatwg.org/multipage/server-sent-events.html#the-last-event-id-header). Titan uses its existing POST operation and bounded retry policy rather than the browser EventSource interface. The generated SDK guide includes the tested method, settings, cancellation, a code example, and a connection diagram.

The full suite and staged checks retain the delivery decision. No task is accepted from these focused results alone. No hook, coverage rule, license rule, or release check was weakened.

The final full run passed 844 tests across 64 files in 300.08 seconds, with ten matched snapshots and 2,248 assertions. Its required coverage check still failed: 54 findings across 131 product source files. The new watcher has no line or function gaps in this run. Socket tests proved recovery after one or two closed connections and refusal after three failed attempts. The earlier full run passed 840 tests but had one additional watcher coverage finding. The added socket cases cover that branch rather than excluding it.

Staged snapshot `fe3c670e60bc7668263d488d1f7424172a56f8ed` passed the configured checks through package policy. Its license check failed with 41 findings. Later socket cases and this final report require a fresh staged snapshot. GitHub reports Actions disabled. No commit, push, main promotion, external provider write, or paid call occurred. Full v2 remains incomplete for the reasons in the table above.

The later staged check of snapshot `615a251b84c473c86ddc56847805a78639faebd9` also stopped at the same 41 license findings. The corrected SDK guide passed its installed-consumer producer again: 16 tests, zero failures, and 20 assertions. The server preview and local SDK archive were rebuilt. A new checked preview installation replaced only the task-owned process and retained its state. This was manual replacement, not rolling-update acceptance.

The running preview passed MCP about, discovery, and selected skill reads. Draft knowledge revision six records the final failures and remaining scope. A clean installed Node SDK consumer read and wrote through this preview and received a saved event. The workspace SDK watcher also read a saved event from this installed server. Its checked SDK guide returned HTTP 200 and contained the new method and connection diagram. The local SDK archive is `dist/preview/titan-sdk-0.2.0-alpha.1.tgz`. Private registry operations and complete release qualification remain unfinished.

## Event stream line endings and comments

The SDK rejected carriage return line endings and dropped events when a comment appeared beside their fields. The new network tests reproduced both defects before the repair. Event reads now accept LF, CRLF, and CR line endings, including split reads. They skip comment lines without discarding adjacent events. Event contracts, sequence checks, reader cleanup, and input limits remain in place. These rules follow the [HTML event stream format](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream). This is not a claim of complete EventSource behavior.

The focused SDK run passed 48 tests with 67 assertions. The PostgreSQL and installed-package run passed 32 tests with 36 assertions. Clean Bun and Node consumers read saved events across server replacement with carriage return line endings and comments. The generated SDK guide records these checks. Type, lint, structure, schema, unused-source, promise, link, spelling, and OpenSpec checks passed. The plain language check found zero issues in the updated guide.

Staged snapshot `f449c813b0de5655dca549f762ce712b7fe29e34` stopped at the same 41 license findings. No hook or license rule was bypassed. The local SDK archive was rebuilt from the tested code. Its SHA-256 is `23ff8ee5e703f199b4696dd5e5a47e50ee036475fefb6e05fb9882fdf08e69a0`. The installed server still responds to MCP about and discovery. Its existing process and state remain in place. No commit, push, main promotion, or external publication occurred. Full v2 remains incomplete.

The final full run passed 860 tests across 65 files in 304.01 seconds. It matched ten snapshots and made 2,264 assertions. All 17 selected mutations were killed. The required coverage check still failed with 54 findings across 131 product source files. The SDK event parser has no measured line or function gaps. The retained log is `.titan-delivery/v2-wire-full-test.log`. Passing tests do not close the unfinished capabilities listed above.

## Native script and template drafts

Scripts and templates now have their own catalog types and saved versions. API, MCP, SDK, streams, and dashboard use the shared catalog operations. Script drafts can name missing tools without blocking an edit. Previews highlight common script languages. Script execution, toolchain checks, full script declarations, import, and export remain unfinished.

Templates have typed fields and seven output formats. The `templates.render` operation checks current access and reads the requested saved version. It refuses wrong fields and limits output before adding more text. Rendering sends no message and executes no expression. Inserted values receive format-specific escaping. Workflow binding to template versions remains unfinished. These drafts do not complete the authoring specification.

The focused authoring run passed 61 tests with 208 assertions. This includes desktop and narrow browser forms, access refusal, saved history, field errors, and output limits. Separate template guards passed 18 tests. Four schema tests proved initialization, rollback after a forced error, and successful retry in isolated PostgreSQL schemas. Schema initialization now uses one transaction and a shared lock. This does not establish a complete versioned migration system.

All 21 selected source mutations caused assertion failures after passing unchanged tests. Four new mutations cover template field checks, type checks, output size accounting, and escaping. No build error or timeout counted as a kill. These checks do not prove complete formal verification.

A checked package was installed and started with the existing private preview state. MCP about reported ready basic checks and 25 tools. MCP created script and template examples and rendered the saved template. A clean installed Node SDK consumer used 11 script languages and seven template formats against this preview. The guide and its screenshot returned HTTP 200 from the installed package. The dashboard is `http://127.0.0.1:7734/dashboard`.

The installed server bundle SHA-256 is `ae2a1db225e2fe1891207a1d96fcc31727bc0a47d282a944acb96790e20ad803`. This was a manual installation, not rolling-update acceptance. The earlier preview process had ended before replacement. The existing private state was retained. No unrelated server, container, or volume was removed. Draft knowledge revision eight records these results without marking them accepted.

The earlier coverage check still reports 54 findings across 137 product files. The new authoring modules have no measured line or function gaps in that report. The new full run executed 945 tests across 68 files in 325.80 seconds. It passed 940 tests and failed five harness snapshot checks. It made 2,508 assertions. The snapshot file was malformed after an edit during the earlier test process. That process later wrote its cached copy over the edit. The file has been restored and updated for the new template tool. The separate harness run then passed all 12 tests and ten snapshots with 116 assertions. The README generator passed 25 tests and refreshed the product page from its updated source input. The full log is `.titan-delivery/v2-native-authoring-full-test.log`. The required coverage check still failed with 54 findings. No commit, push, main promotion, or full v2 delivery is claimed.

Staged snapshot `1f5b9a9774095a454009600ab91e3b0b411b4260` passed the configured checks through package policy. Its license check failed with 41 findings. The staged gate stopped there. The hook did not rerun the complete suite after that failure. No license rule or hook was bypassed.

The privately packed SDK archive SHA-256 is `8061b88eded32166d8c842f7a12d68828431104487da1ef78033d40a717ca9ce`. The installed preview received the refreshed checked documentation file without replacing its running process. Its product guide returned HTTP 200 and showed the new draft authoring text. This manual documentation refresh does not establish automatic updates or complete hot configuration changes.

Full v2 remains incomplete. The earlier capability table and remaining OpenSpec tasks still apply. No commit, push, main promotion, external provider write, or paid call occurred.

## Startup and recovery follow-up

Startup now saves database change versions and checksums. A checksum checks that the saved SQL text matches this code. Pending changes and their saved records share one transaction. Startup refuses changed checksums, missing earlier versions, and unknown later versions. Applied SQL must stay unchanged when adding a later change. This history check does not inspect every table for changes made outside Titan.

Lock waits stop after five seconds. Each SQL statement has a thirty-second time limit. These limits stay inside the startup transaction. A current database no longer needs its tables rebuilt at each start. The PostgreSQL tests held both the shared startup lock and a table lock. Both waits failed within the limit. Releasing each lock allowed a later attempt to succeed. Separate tests checked rollback after a failed change and refusal of changed history. All 11 tests passed with 40 assertions. Process interruption during a change remains untested.

The full suite then passed 952 tests across 68 files, with ten snapshots and 2,535 assertions, in 329.04 seconds. This run included the dashboard, MCP, SDK, local installation, harness, and selected mutation checks. The coverage gate still failed with 54 findings across 138 product sources. The new database change module had no measured line or function gaps.

Both installed user and project startup checks now read the three saved database change versions. Their separate suite passed ten tests with 72 assertions. It generated the updated startup guide. These runs used the existing test database. They do not prove complete container deployment or upgrade recovery.

## Documentation recovery repair

A failed guide read stayed cached. Restoring valid bytes with the same timestamp and size left later requests broken. Two new installed-server checks reproduced this fault with invalid JSON and an invalid guide version. The first test attempt also exposed an early fixture cleanup error. That fixture error was fixed before checking the product fault.

The server now clears a failed cached result. A later request can retry without a restart. Internal guide failures return a server error rather than a bad-request result. The tests restored the original bytes with the same timestamp and size. Both recovered the guide and its checked image. The affected documentation and dashboard suites passed 35 tests with 102 assertions. Type checks and code quality checks passed after this repair. The complete suite has not been rerun after it.

## Dependency license repairs

Three pinned dependency patches repair missing license records. No allowed-license rule changed. Khroma 2.1.0 now declares MIT in its package record. Its existing license text stays unchanged. The checked release files are [the package record](https://raw.githubusercontent.com/fabiospampinato/khroma/v2.1.0/package.json) and [the license](https://raw.githubusercontent.com/fabiospampinato/khroma/v2.1.0/license). The installed license file SHA-256 is `66b333b0f66759a0b710459e03f7029abe17f4358114a128d2c972e642961b49`.

The OpenCode SDK and plugin packages now retain their original release license. Their package records declare MIT at version 1.15.13. The checked sources are [the SDK record](https://raw.githubusercontent.com/anomalyco/opencode/v1.15.13/packages/sdk/js/package.json), [the plugin record](https://raw.githubusercontent.com/anomalyco/opencode/v1.15.13/packages/plugin/package.json), and [the release license](https://raw.githubusercontent.com/anomalyco/opencode/v1.15.13/LICENSE). The copied file SHA-256 is `625f0f619133f89bbbb2abe37369613dfa1885eba1e50d02170deb62bb42cb6b`.

The license command rebuilt the notices and still failed with 38 findings. The license unit and command checks passed 18 tests with 40 assertions. Package policy passed with zero findings across 12 workspaces. These repairs do not clear the full license gate or establish full legal compliance. Full v2 delivery, commit, push, and main promotion remain unfinished.

## Migration mutation checks and installed preview

Three new source mutations remove checksum, version order, or unknown-version checks. The first run left the version order mutation alive. The old missing-version case also broke checksum order. It could not test the version check on its own. A new case shifts version numbers while keeping checksums in their original order. After this test repair, all three mutations caused assertion failures. The public mutation command passed with all 24 selected mutations killed. Its combined command and migration guard suite passed six tests with 27 assertions. No build error or timeout counted as a kill. These selected checks do not prove complete formal verification.

The README generator passed 25 tests with 174 assertions. It refreshed the product and package pages. A checked preview archive was built, installed in a new private review folder, and started with the existing private state. Only the preview process started in this turn was replaced. Its stop completed with exit code zero. MCP about then reported ready basic checks at `http://127.0.0.1:7734/dashboard`.

The installed server bundle SHA-256 is `f8106a213bb9bae20baf1159f8019eeb6e907b9b0c8ad1e78f21a0d831d7b446`. This is a manual review installation. It does not prove automatic upgrades or the full v2 workflow. The same 274-task OpenSpec change remains active, with two accepted tasks. Its unfinished work has not been removed or marked complete.

## Process loss during database changes

New tests stop a real migration process with SIGTERM and SIGKILL. A table lock holds the first schema change after the transaction starts. The test checks the active SQL before stopping the process. It releases the table lock and waits for PostgreSQL to close that connection. New tables and saved change history are absent after rollback. Only the table prepared by the test remains. A later start applies all three changes.

Two other cases check successful fresh and repeated starts in separate processes. The installed-startup documentation scenario also checks process loss. These combined tests passed 14 cases with 92 assertions in 16.10 seconds. Type, code quality, flat-test, and plain-language checks passed. These cases do not prove recovery from power loss, damaged storage, or a full product upgrade. Task 1.3 remains open for its complete storage and container contract.

## Retained license notices

Both installed Linux Biome binary packages now retain the three license files from their matching 2.6.8 parent package. These files are MIT, Apache, and the original Rome MIT notice. Their SHA-256 values are `4f6a0d776a00c0f46e1da1879321896071494229aa3219862a625e4560691a3a`, `e2746aba8799f7a3378259f36a83a079e811ca7926cbdd248a2eb7ca9cbbac5d`, and `dd3cd750e06451ce467ac3dbc1b437f4474e81fdde45153c95ab6ea1cffc6747`.

The scanner also missed names such as `ROME-LICENSE-MIT`. It now reads these prefixed names under its existing file and path limits. The license unit and command checks passed 20 tests with 46 assertions. The license command rebuilt notices and still failed with 36 findings. No allowed-license rule changed. These local Linux repairs do not establish license qualification on other hosts.

Staged snapshot `887cddc62ae3c5e77cbd459a172faea6b67e4630` passed the configured checks through package policy, then stopped at 38 license findings. That snapshot preceded the Biome repairs and process-loss cases. No commit, push, main promotion, or full delivery is claimed.

## Complete recovery test run

The new full run passed 962 tests across 70 files in 334.27 seconds. It matched ten snapshots and made 2,576 assertions. This run includes the documentation cache repair, server error replies, process-loss cases, and prefixed license names. The log is `.titan-delivery/v2-process-recovery-full-test.log`. The required coverage check still failed with 55 findings across 138 product source files. Child-process tests do not fill the parent process coverage record. No missing file or function was excluded.

Four later dashboard tests checked healthy and closed database connections. Healthy pages returned HTTP 200. Database failures returned HTTP 500 without the database URL or raw driver error. These tests passed with four assertions. They did not change product source. Type, lint, unused-source, and flat-test checks also passed.

Seven later license-only patches retain exact upstream MIT files. They cover Lefthook 2.2.2 and its installed Linux binary, both installed Linux dprint 0.65.0 binaries, and three dprint plugins. The checked plugin versions are Markdown 0.29.0, TOML 0.10.0, and Dockerfile 0.8.0. Their sources are the matching release files for [Lefthook](https://raw.githubusercontent.com/evilmartians/lefthook/v2.2.2/LICENSE), [dprint](https://raw.githubusercontent.com/dprint/dprint/0.65.0/LICENSE), [Markdown](https://raw.githubusercontent.com/dprint/dprint-plugin-markdown/0.29.0/LICENSE), [TOML](https://raw.githubusercontent.com/dprint/dprint-plugin-toml/0.10.0/LICENSE), and [Dockerfile](https://raw.githubusercontent.com/dprint/dprint-plugin-dockerfile/0.8.0/LICENSE).

The copied file SHA-256 values are `bada014d17255e0adcb77f0f3fdc65949fc9623e334999ad1dad4c102e0cbf43`, `f49eac7bc59816a4b7fffd64914169ef46deb636f94b77eaa274e7352983c3fa`, `193c768fb8fe4ec0c69902f6e67f10550bf5abaed1925c87bf1e4740d875cfcc`, `cca6ac7ebae91401de7520120a57225886f308456123f29d0728e50ff2f3b494`, and `9039b024904a2a6f54c8594647d8f8e16029f9b6c0067ca345f3c59a2e033674`. They follow the source order above. The frozen lock file installation passed with scripts disabled. The license checks passed 20 tests with 46 assertions. Regenerated notices still failed the full license check with 29 findings. No allowed terms changed, and full legal compliance remains unproven.

## Remaining license findings

Fifteen further license-only patches retain matching release text. Six native packages use the installed parent files for OXC parser 0.156.0, OXC resolver 11.24.2, and Rolldown 1.2.19. Each parent names the exact binary version. The Rolldown patches also retain its third-party notice. The two OXC files share SHA-256 `95ced5ecf1133fbf41d409b5555c86c344f83f3b019926057ddbc07cfdcc27b3`. The Rolldown license and notice hashes are `23ecfff35a5a2e80d92142f75228912c3b1abc4b5a8337a821ff4397e2f9f734` and `a877291d800ed43692f3f9ae09d8e01cc6f7293ad39d43896059c188ffbb8b7c`.

Seven packages retain the original [Yuku 0.19.0 license](https://raw.githubusercontent.com/yuku-toolchain/yuku/v0.19.0/LICENSE). Its SHA-256 is `8ac8d8d1663cc193ccb3fde7494ccb8e41d63de07047c20c6778c24ca09bc37f`. These packages are core, parser, code generator, tree helpers, types, and both installed Linux binaries. The YAML formatter retains its [0.6.0 release license](https://raw.githubusercontent.com/g-plane/pretty_yaml/v0.6.0/LICENSE), with SHA-256 `2efe0331e360cdaa2701ae0b42fa1ce6002ee52675d648a0c49029b5f27eb734`.

Bun failed to prepare the msgpackr native package for patching. A new-file diff was prepared from its matching 3.0.7 parent license instead. Bun applied that diff through its normal install checks. The installed file matches the parent SHA-256 `d00470775464c789c7ac04cfba3bf1b79ef149790eb72556d1c51d8f50c8e7f3`. No executable file changed. The frozen lock file install passed again with scripts disabled.

The license command now fails with 14 findings, down from 41 before these repairs. Twelve require review of their terms. Two still lack retained license text: Bun types 1.3.10 and Kubernetes types 1.30.0. The log is `.titan-delivery/v2-licenses-current.log`. The runtime and build dependencies still need complete release qualification. No allowed terms or required checks changed.

Staged snapshot `307d29a1c7a5b3452d5f6c98275a596b4c5f0f62` passed its configured checks through package policy, then failed at 29 license findings. It preceded these fifteen patches. Full v2 remains incomplete, including the runtime capabilities listed earlier. No commit, push, main promotion, or external publication occurred.

## Installed SDK instructions

The SDK archive omitted its README. The build now includes the generated package guide and a quick start example. Tests read that example from the installed package and run its exact code through Bun and Node. Both read the server version and dashboard address. Two unsafe origins failed with schema errors before a request. The installed SDK suite passed 26 tests with 30 assertions in 12.57 seconds. The package guide producer passed 11 tests with 143 assertions. Type checks passed after this change.

Before this README repair, staged snapshot `764bdf1e6b20cbeb51461a56323667da99e99b5d` passed its configured checks through package policy, then failed at 14 license findings. A separate installed SDK, license, and dashboard failure run passed 46 tests with 76 assertions. The full 962-test run preceded the README change. No later complete-suite pass is claimed.

The running review server kept its existing process and state. Its checked documentation file was refreshed from the verified preview archive. The startup guide returned HTTP 200 and showed the process-loss checks. This manual file refresh does not prove automatic updates. Private draft knowledge revision eleven records the measured results and unfinished scope. It has not been accepted as release evidence.

Staged snapshot `58d51afe3500d0047899e567dc04fea15314fa00` includes the README repair. It passed configured checks through package policy and failed at the same 14 license findings. Its spelling check found zero issues across 681 files. The repacked private SDK contains seven files, including its generated README. Its SHA-256 is `058a0432cb3e359d4a59bd9ed1ed6a7bdc5259cd2db04d52c135c5c917543c6c`. The running dashboard returned HTTP 200 for its updated package guide and showed the quick start. Draft knowledge revision twelve now records this result. No process restart or external publication occurred.

## Reviewed package terms and source checks

The installed package license check now passes. Twelve saved reviews bind the package name, version, declared terms, and retained notices to a SHA-256 hash. Each review records its source, chosen terms, and distribution duties. Changed packages and unused reviews fail the check. The global list of allowed terms did not expand. Two notice patches retain standard reference text and explain the missing original grant. They do not invent copyright holders. Complete legal compliance still needs the separate runtime and image checks.

The full local suite passed 1,039 tests across 76 files in 345.70 seconds. It matched ten snapshots and made 2,722 assertions. The coverage check then failed with 47 findings across 138 product source files. No source was excluded. The log is `.titan-delivery/v2-reviewed-license-full-test.log`. Later tests are separate from this complete run.

About now uses the configured local port. Database setup now passes the current environment to the selected container command. Earlier tests passed a fake engine path, but native process creation used the original environment. That defect started one real test container. Its installation label and temporary mount were checked before that exact container was removed. No general prune ran. The temporary database folder was then removed through the container user namespace. No folder from that incident remains.

New source tests check actual item selection, saved stream changes, paused updates, and removed access. They also check damaged installed guides and images. A new transport test found that an MCP session could remain open after its HTTP client left. Request cancellation now closes the stream and session. The focused transport cases passed. These tests use injected transport failures. They do not establish native harness fault recovery.

The existing review installation is available at `http://127.0.0.1:7734/dashboard`. It still uses the earlier saved bundle. Restarting that bundle did not install the new source changes. The single OpenSpec change remains active with two accepted tasks. Full v2, rolling upgrades, hosted access, formal proofs, and federation remain unfinished. No new commit or push is claimed in this checkpoint.

## Stream close and database deadlines

Staged tree `0ed3148691c0b12fac99cd1f0a9ee890d65fbd6f` passed its policy, license, specification, and documentation checks. Its full test run passed 1,087 tests but timed out in one installed Node stream case. Coverage still had 22 findings across 138 product source files. That tree did not earn a passing gate receipt.

The SDK now aborts its request before releasing the stream reader. A focused run passed 52 tests across four files. New tests also detect the old close order and a retained reader lock. Both isolated source mutations caused assertion failures. The mutation command passed its unchanged baselines before scoring either change.

MCP stream cleanup now closes each session once. New tests cover direct body cancellation and HTTP client loss. Other source tests cover access changing during run listing, unsafe harness files, failed shutdown, and database readiness failure. The readiness fixture uses a mocked engine and starts no real container.

A stalled database query showed that requesting cancellation alone did not bound the wait. Access and doctor checks now use a shared five-second deadline. They still request query cancellation. The deadline also returns a failure if cancellation itself throws. A focused run passed 31 tests with 58 assertions in 31.50 seconds. It included browser cleanup, blocked access and doctor queries, and cancellation errors. Test connection cleanup ended within the following second.

These later source changes require a new complete staged gate. No passing complete gate, new commit, or push is claimed in this checkpoint. The full v2 scope and remaining acceptance tasks stay unchanged.

## Complete stream and deadline test run

Staged tree `0f93fb15dc5cbbea9428b04e044efff289ca7d1c` passed 1,118 tests across 85 files in 393.93 seconds. It matched ten snapshots and made 2,923 assertions. The installed Node stream case that had timed out passed. All configured checks before the test run passed. Coverage still failed with seven findings across 139 product source files. The log is `.titan-delivery/v2-stream-deadline-staged-gate.log`.

The remaining checks now exercise named sharing controls, the live reload button, failed transport cancellation, and run cancellation through HTTP and MCP. A file access fixture now returns a rejected promise, matching the real file API. SDK tests distinguish network errors from application errors. The blank-row builder uses separate returns for steps and references. This keeps both results unchanged and avoids an uncovered closing-call line in Bun's source map. Coverage thresholds and source inventory stay unchanged.

Startup failure also closes telemetry before closing its database. The source startup suite passed 27 tests with 53 assertions in 22.45 seconds. Temporary folders left by earlier failed health tests were removed by their exact paths. No general cleanup ran.

## Review push and container use

Commit `e7352e3f1345a386d88f34623c95e2f80a29d0fe` reached `origin/review/titan-v2`. Its complete gate passed 1,123 tests, ten snapshots, and 2,929 assertions in 393.77 seconds. Coverage checked 139 product sources with zero findings. The commit hook also passed its README generation tests. Hooks remained enabled. GitHub Actions was disabled before the push. These checks do not establish full v2 delivery.

The private review installation now runs Titan and PostgreSQL in two containers. The Docker CLI uses rootless Podman 4.9.3 on Linux. This does not establish a Docker Engine, Mac, or Windows pass. Titan runs as the `bun` user with a read-only filesystem and a loopback host port. PostgreSQL uses synthetic local test data. Its trust authentication is not a hosted security configuration.

The prior task database was backed up before its owned container and volume were removed. The checked dump contains 21,217,920 bytes. Its SHA-256 is `4e0a72ce6169c756e267d6a9eb46cf248b5fa4e81e5b756d32908f96dc74e44a`. Restoration into the replacement PostgreSQL container completed without error. Unrelated containers and volumes were preserved. Private dumps, configuration, and test records remain outside Git.

The official MCP client read About, capabilities, saved work, skills, traces, metrics, and logs from the container. Each activity query returned 20 stored records. The registry exposed 26 operations after claim renewal was added. These observations establish working requests and stored activity for this installation. They do not establish complete lifecycle telemetry or full product acceptance.

## Claim renewal, file settings, and native skills

The current source adds `runs.renew` through the shared registry. Renewal checks the current actor, harness session, token, revision, expiry, and run time limit. It preserves the token and attempt count. The dashboard action and installed SDK use the same contract. An expired claim in the delivery run was refused. No successful verification report was substituted for that refusal.

The config package now reads a bounded JSON configuration file through `serve-config`. Container binding requires an explicit loopback public address. Invalid files, unsafe addresses, directories, and symbolic links are refused. File changes are not yet applied while the server runs.

New workspaces receive the native `Work through Titan` skill during their creation transaction. Its identity and initial version are fixed. The installed harness file now tells clients to connect and read the native skill. It does not carry a second work catalog. Restart preserves edits and removals. Existing workspaces are not silently reseeded. The review workspace received the same guidance through MCP authoring.

The focused startup, lifecycle, configuration, and native skill run passed 27 tests with 104 assertions. Harness installation checks then passed 12 tests, ten snapshots, and 121 assertions in 52.36 seconds. Those checks cover five client setups and native skill retrieval through scripted MCP sessions. They do not prove live model choices or native hook execution in every harness.

A separate unit and integration run passed 594 tests with 1,008 assertions before the native skill change. Type, boundary, schema, promise, and unused-code checks passed after the later changes. The current source still needs its complete gate. No later commit or push is claimed here.

The user requires MCP use for product work and automated dashboard acceptance. Product work uses MCP. Automated dashboard tests remain part of the unchanged delivery suite. Full v2 acceptance remains open. No task was marked complete from a draft record or these focused checks.

## Native skill container checks

The rebuilt image is `55e3fc1677e5dfa58e35fc785f8497c86b4392b90bc6e9e2cfdfcd4583447ed7`. Its server bundle SHA-256 is `ee28a9ce5bf52ff0d39b14ce1251ef6895f2942ceffe2bb362a8af68d9ad3d26`. The running file matched the local packaged file. A fresh workspace in that container returned its seeded skill through MCP. An edit survived restart. Removal survived another restart, while the original saved revision remained readable. The original review configuration was restored. Its knowledge record was then read and updated through MCP. These checks used the same server and database pair.

Staged tree `3c986f48d9e3eedb177d463603a8b9ec2ae8f9f5` passed 1,153 tests across 87 files in 397.77 seconds. It matched ten snapshots and made 2,974 assertions. Its coverage check failed on three lines in the new file-start command. The source path had only run in child processes. New tests now call that entry path directly for valid local and container settings, missing arguments, and extra arguments. Coverage requirements and source inventory did not change. A new complete gate is required before commit.

Review then found a run deadline defect. A still-live claim could submit a result after the overall run limit. New MCP and HTTP tests both reproduced that failure. The shared claim-owner guard now checks the run limit. New claims also cap their expiry at that deadline. All 16 focused renewal and deadline tests passed after the repair. Type and code quality checks passed. The earlier gate for tree `a4a2e8443e578952030a21d89aaf1338e5568687` was stopped after this source change. It did not receive a passing receipt. Only its identified process group was stopped. The complete gate must run on the corrected snapshot.

## Verified native skill review push

Commit `8f69bddaa0a68ac5abdde57325b816402cb01d6e` reached `origin/review/titan-v2`. Its tree `6691002dbdb7615f3f1ab84e14c3168e41a56c7a` passed 1,161 tests across 87 files in 399.75 seconds. It matched ten snapshots and made 2,990 assertions. Coverage checked 139 product sources with zero gaps. All 26 configured source mutations caused assertion failures. Commit and push hooks stayed enabled. GitHub Actions was disabled before the push. These checks do not establish full v2 acceptance.

The review server now runs image `0a43dfe3fe26715b4622f049ef5362daf9aa90e4332ddf6389a6b2ebe7ee3f81`. Its bundle SHA-256 is `d2a24a4ee4dedfde8670c19576fd8c03a22f2a46edf35442dbee554805ca5d44`. The running file matched the checked local bundle. The existing database and saved work survived this manual replacement. This does not prove automatic updates or rolling release recovery.

The delivery run exceeded its time limit and its verification claim expired. It was cancelled through MCP without reporting verification success. Its saved state survived container replacement. Draft knowledge revision twenty records the passing gate and review push. Draft knowledge does not grant release acceptance.

## Removed inputs and new run admission

Further review found that new runs could use removed workflows and skills. Four MCP and HTTP tests reproduced this defect. Each request created an unwanted second run. The shared admission path now refuses removed inputs while retaining existing run history. Retries of an already saved start request return the original run.

The repair checks the workflow and every linked input under the existing database read locks. Tests also cover removed personas. The mutation suite now includes a change that disables this admission check. These later changes require a new complete staged gate and container check before another push. No acceptance task was closed from the earlier passing gate.

## Removed-input repair verification

Commit `ad9c89a889ad04b026ef2235844d5710f7a4b868` reached `origin/review/titan-v2`. Its complete gate passed 1,169 tests, ten snapshots, and 2,998 assertions in 404.17 seconds. Coverage checked 139 product sources with zero gaps. The sequential guide run passed another 54 tests. All 27 source mutations had passing baselines and caused assertion failures. Their saved reports matched current source hashes. A separate concurrent mutation attempt timed out during migration-lock tests. That timeout did not count as a killed mutation.

The container first reproduced unwanted admission with a removed skill. The repaired image refused a new request through MCP. It replayed the original saved start request and retained both saved cancellations. Its bundle hash matched the local packaged file. Exactly two task containers remained running. Hooks stayed enabled and GitHub Actions was disabled before the push. Full v2 acceptance remains open.

## Full history recovery

A later MCP check made 128 saved changes in a controlled run. The server then refused cancellation and kept the run active. Four regression cases reproduced missing cancellation, missing completion, and unclear limit errors.

The repair preserves the 128 work-change limit and adds one final slot. Only a closed run may use that slot. New work and renewals stop at the work limit. Cancellation and a result that closes the run may save the final event. Existing full runs can close without deleting their earlier history. Schema checks reject active runs that consume the final slot. The extra slot has a fixed bound; it does not permit further active work.

Six focused cases now pass. The run mutation list includes the reservation check. Generated mutation counts now come from the registered cases. The new source needs its complete gate and a container recovery check before another push. No completed task or full release acceptance is claimed here.

The first complete check stopped after five harness snapshots reported an old contract hash. That run did not pass. The schema now states both history bounds in OpenAPI. The reviewed snapshot changes contain only five contract hashes. All ten snapshots remain. The harness run passed twelve tests and 121 assertions in 50.54 seconds. A new complete check must pass on this exact source.

## Checked history repair and size recovery

Commit `5b0996960378b0ec2853d4e761bc339559a58871` reached the review branch and matched its remote reference. Its complete gate passed 1,179 tests, ten snapshots, and 3,008 assertions in 420.71 seconds. Coverage checked 139 product sources with zero gaps. All 28 configured mutations caused assertion failures after passing baselines. Their source hashes matched. The root guide run passed 60 cases in 40.21 seconds. Hooks stayed enabled and Actions was disabled before the push.

The rebuilt container closed the real stuck run at revision 129 through MCP. Its first 128 history entries remained unchanged. The saved read and repeated cancellation matched. The separate recovery assignment survived replacement and was reported for review. The running bundle matched the local packaged file. This check used one harness and manual replacement. It does not establish independent review or automatic upgrades.

A later MCP size check found another fault. A valid active run reached 524,287 bytes and could not cancel. Its state and revision remained unchanged. The new repair retains the 524,288-byte active limit. It reserves 193,024 bytes for closing only. Two final result copies can each need six JSON bytes per character. The allowance also reserves 1,024 bytes for event fields. Closing cannot remove earlier history or allow another active change.

Boundary cases cover cancellation, completion, escaped output, refused active work, and oversized closed records. Fast boundary fixtures use synthetic database records. The container fault used actual MCP authoring, claims, and results. The new source still needs its complete gate and container recovery check. Full v2 acceptance remains open.

## Size repair checks and remaining scope

Local source commit `f789129ba080c8077db7bbfa9f4b643321d1f341` passed the complete gate. It ran 1,193 tests, ten snapshots, and 3,022 assertions in 430.23 seconds. Coverage checked 139 product sources with zero gaps. All 30 configured mutations caused assertion failures after passing baselines. Their saved reports matched current source hashes. The first gate stopped on one spelling error in this report. The corrected gate passed without changing a check or word list.

The guide now states that the 512 KiB limit applies to active runs. Its producer passed 66 cases with 65 assertions in 12.15 seconds. The final image is `314017c0aa457011a242724001cf014f99123dca8cb8509ac966da5ae946e66c`. Its running bundle matched SHA-256 `4069a3ecc56641c1553e1262039b81f03c3dc9c85412bc78fe8a529490cdcfd7`. Only the owned server was replaced. PostgreSQL and saved work remained in place.

The real size-boundary run closed through MCP at revision thirty. Its saved size changed from 524,287 bytes to 524,460 bytes. Every earlier history entry remained unchanged. Repeated MCP calls, SDK reads, and SDK retries returned the same saved result. Two probe scripts first failed on module resolution and an incorrect health-status comparison. Neither changed the run. The corrected probe used the declared SDK dependencies and status constant.

The separate verification assignment survived replacement. Its completion request was refused after the claim expired. The same harness reclaimed that task through MCP with a new token and second attempt. Its report now awaits review. No database or expiry bypass was used. This is one harness, not independent review or multiplayer acceptance.

The reference review read scratch-pad at `8526a1950e94f33589ec86aa51626cd666b41a8d`. Its pipeline includes identity, rate limits, policy, validation, caching, execution, masking, and observation. Titan's shared dispatcher checks schemas and records activity. Its operations check local access. Complete reference pipeline parity remains open. This source review does not qualify hosted access.

These repairs do not close the remaining v2 scope. Complete source checking, script execution, automations, team identity, federation, formal release gates, configuration controls, artifacts, and rolling updates remain unfinished. The single change still records two completed tasks out of 274. The review installation is not qualified for the complete requested v2 use. No main promotion or full release acceptance is claimed.

## Guide packaging and hook isolation

The next normal commit hook refused the candidate. It passed 1,187 tests and failed six cache cases in 429.84 seconds. The tests inherited Git checkout settings from the hook. Their temporary repositories then used the enclosing repository's receipt folder. Verification commands now clear checkout settings before starting checks. Ordinary settings remain available. Four process cases cover ordinary settings and two inherited Git directory settings. The two inherited-directory cases failed before the repair. All 21 focused build and cache cases now pass. Type checking also passed. The complete hook must pass again before a push.

The packaged documentation contained 38 guides from 39 registered producers. The local build producer wrote its guide without the receipt that packaging requires. A new packaging assertion reproduced the missing guide. That producer now uses the shared guide writer, which saves checked input and output hashes. The assertion then passed. This repairs one registered guide. It does not establish complete documentation for unfinished capabilities.

The next complete attempt passed 1,188 tests and failed ten settings cases in 517.85 seconds. It also reported one error and five coverage gaps. The cache regression cases passed. Competing settings requests stalled first; later settings pages then timed out. A separate run of the unchanged settings suite passed all 31 tests and 105 assertions in 16.29 seconds. This does not explain the earlier stall. A fresh complete gate remains required. No timeout or coverage threshold was changed.

## Private state scans and request checks

The earlier retry passed 1,197 tests and 3,027 assertions in 430.57 seconds. Coverage checked 139 product sources with zero gaps. Commit `bacae3d647ea1ddb15c28fedf17f65e56d568227` reached the review branch with hooks enabled. The passing retry did not explain the earlier settings stall.

The root spelling command then failed when it entered the private PostgreSQL folder. Its global container-file search could also read Git metadata. Two new cases reproduced this unwanted reading. The bounded source walk now skips private runtime folders before entering them. It retains generated guides and owned container files. Fourteen scan cases pass. The root command checked 761 files with zero findings while PostgreSQL remained running. The word list and spelling rules did not change.

Four request cases returned field errors before checking denied access. Two stream cases had the same fault for cursor fields. All six failed before their repairs. Registered operations now require an access check before shared input checks. Streams check access before cursor parsing and continue to check current access during polling. All ten request cases pass. This does not establish full request pipeline parity. The MCP library and installed SDK also have their own input checks.

The public mutation scenario passed in 44.53 seconds. All 33 configured source changes caused assertion failures after passing unchanged tests. Three new cases cover shared request access, current roles, and stream cursor access. This remains a selected source test set. It does not replace formal proofs or complete product mutation coverage.

These later source changes still require a complete gate and a rebuilt container check. Full v2 acceptance remains open. No task was closed from these repairs.

The first complete attempt stopped at the schema ownership check. The new scan counter used a plain data type. It now derives from a Zod schema, as the repository requires. The schema check passed after this correction. The complete gate must run again.

The next complete attempt passed 1,219 tests and failed two health cases in 456.34 seconds. Coverage reported one affected source. The new access check stopped About before it could report a failed database. About now retains its existing database-failure diagnostics. Confirmed access denials still fail. The focused health and request suite passed 26 cases and 68 assertions in 6.83 seconds. No timeout or coverage rule changed. A fresh complete gate remains required.

Snapshot `325d58688113137fe08450edc7dc9d00ff87eec3` then passed the complete gate. It ran 1,221 tests and 3,067 assertions in 442.20 seconds. It matched ten snapshots. Coverage checked 139 product sources with zero gaps. No earlier failure was counted as a pass.

Two further cases found unwanted scans inside nested projects. The scan now skips private project and Git folders at every depth. Similarly named source folders remain checked. All eighteen scan cases pass. The root spelling command checked 765 files with zero findings. These final tooling changes require another complete snapshot gate.

The separate release check refused promotion with 901 pending scenarios across the repository's changes. That count includes other changes. The single v2 change still records two accepted tasks out of 274. No full v2 release or main promotion is claimed.

## Checked repair and shared request limits

The final scan snapshot was `1b38c5f0ff47163522d3fa4e8229a747bd2f73a4`. Its complete gate passed 1,225 tests and 3,075 assertions in 449.68 seconds. It matched ten snapshots. Coverage checked 139 product sources with zero gaps. Commit `30201372f3f41a5c55433ffd8431af6f9975795f` matches the remote review branch. Normal commit and push hooks ran. GitHub Actions was disabled before the push.

The review server was replaced while PostgreSQL stayed in place. Its running bundle matched SHA-256 `0e0fda1a093b9166d82050730ccefc460c55d7a6db88bd821eb9c2913b92f064`. Its documentation matched SHA-256 `53aff1121eddf0409187e6d486d13f8f6e08fa4eeee8f6870aa49dfca6aecf2d`. MCP reported a ready server. With catalog writes disabled, malformed HTTP input now returned 503. The test restored the original settings through MCP. The bounded repair report awaits review in Titan. One harness does not establish independent review.

The next work adds one saved request window for each workspace membership. PostgreSQL admits competing calls through one atomic change. HTTP, MCP, SDK, dashboard operations, and event reads use the same count. Basic health checks remain available. No extra service or container was added.

A test found that refused calls delayed admission after the limit increased. The count now includes admitted calls only. All 23 focused admission cases passed with 42 assertions in 2.69 seconds. They cover mixed clients, expiry, changed limits, separate people and workspaces, restart, grants, streams, and safe write retries. Older clients preserve the new settings when saving their existing fields.

The request controls also passed browser and installed SDK checks before the final stream change. That run passed 70 cases and 169 assertions in 33.66 seconds. It used the privately installed SDK under Bun and Node. The complete candidate still requires a fresh gate after the later changes.

The fourth schema change exposed a fixed history-read limit. A future database version could be hidden from the guard. The read now includes one row beyond the current change count. The future-version case then passed. The table-lock fixture starts from the original base tables and retains its lock timeout and recovery checks. Applied schema text was not rewritten.

The new table already exists in the shared review test database. The running earlier bundle does not yet include request limits. Its startup is not a checked rollback for schema version four. Complete verification and a new container check remain required before this work can be pushed. Full reference pipeline parity and the rest of v2 remain open.

The first complete request-limit gate failed seven tests. It passed 1,247 tests and 3,118 assertions in 489.55 seconds. Coverage checked 143 sources with zero gaps. Five harness snapshots expected the earlier schema hash. Two installed-startup cases expected three migrations instead of four. The changes now record the added settings and migration. No assertion, timeout, or coverage rule was removed. The corrected candidate requires another complete gate.

## Request limits checked and pushed

The corrected tree was `8d61dc39540bf9c3c6a085ccc40c6a5fbcf03984`. Its complete gate passed 1,254 tests and 3,143 assertions in 484.30 seconds. It matched ten snapshots. Coverage checked 143 product sources with zero line or function gaps. The root documentation scenarios then passed 66 tests and 187 assertions in 107.55 seconds. All 37 configured source mutations failed their unchanged assertions.

Commit `14b100c58ab6954bae180e0288ff4ba6ad553a2e` reached the review branch. Normal commit and push hooks passed. GitHub Actions was disabled before the push. The remote branch matched the exact commit.

The new review container retained the same PostgreSQL container and configuration folder. Its running server bundle matched SHA-256 `710c2be7f746904ccdc6872be69feea9991d3b8f4063316688707006f8c3efba`. Its 39 packaged guides matched documentation SHA-256 `9f2e11745dfea7dea50ab5513ace680aba5aa611ac162d4631323dd4920b24f1`.

The running service admitted four calls across MCP, HTTP, and SDK clients under one shared limit. The next HTTP call returned 429 with a one-second retry value. About remained ready. The original settings were restored through MCP at revision six. This used a Docker CLI connected to Podman on Linux. It does not establish a Docker Engine, macOS, or Windows pass.

The new private database dump contains 53,551,951 bytes and a PostgreSQL archive header. This dump has not passed a restore test. The earlier application image cannot restart against schema version four. No schema rollback qualification is claimed.

## Formal checks in progress

The lease decision in the current source uses a pure TypeScript function with exact integer time values. A restricted translator reads its actual return expression. Independent Dafny conditions require the correct person, session, token, run state, time bounds, and acceptance of valid inputs.

The first public proof command passed. It proved the decision, passed its separate audit, and rejected five weakened rules. Each weakened rule produced solver output. Separate concrete inputs failed the original built TypeScript function and passed the matching weakened function. These include exact integers above the JavaScript safe integer range.

The tool check binds all 290 files of the checked Dafny release. Source, template, translator, runner, tool, and built check hashes are retained. The command bounds file traversal, input size, output size, and tool execution. An empty tool folder first returned an internal schema error. It now returns the same clear tool-change error as other invalid folders. All four invalid-folder cases pass.

The first formal command scenario passed in 6.21 seconds. The focused run passed 57 cases and failed that empty-folder message case. The four folder cases then passed after the repair. A complete gate remains required for these new changes.

This is a proof of one pure decision. The translator, compiler, solver, and local tool folder remain trusted. Database transactions, distributed coordination, other hosts, other container architectures, and complete service proofs remain open. No v2 acceptance task was closed. Full v2 remains two accepted tasks out of 274.

The first complete formal-check gate passed 1,310 tests and failed two dashboard documentation cases in 478.87 seconds. It matched ten snapshots and ran 3,198 assertions. Coverage checked 147 product sources with zero gaps. The new guide was first in the guide list, which changed the default page. The dashboard guide now remains first. The new guide has a readable menu label and separate desktop and mobile browser cases. Existing dashboard help assertions remain intact. The corrected candidate requires a fresh complete gate.

The focused retry passed the default page checks but found stale output in both new guide cases. The documentation suite now runs the registered proof producer before opening its page. All sixteen documentation cases then passed with 94 assertions in 27.44 seconds. Type checking and the plain-language checks also passed. Complete verification remains pending.

## Formal decision checked and pushed

The corrected tree was `eac6574e3113ccffec50a8c615e1d845425149f8`. Its complete gate passed 1,314 tests and 3,226 assertions in 489.52 seconds. It matched ten snapshots. Coverage checked 147 product sources with zero line or function gaps. The root documentation scenarios then passed 68 tests and 103 assertions in 85.95 seconds. All 37 configured source mutations caused assertion failures after passing unchanged tests.

Commit `fa7cec43eb39d138faebcb1fd5b7b3ffb9fefe4c` reached the review branch with normal hooks. GitHub Actions was disabled before the push. Local and remote branch heads matched.

The replacement review server kept PostgreSQL and the same configuration folder. Its running bundle matched SHA-256 `6d0800c511ede23383dba2783ef3bdf99feadd30b242773701ef49384f1c3248`. Its 40 packaged guides matched documentation SHA-256 `70e789a5a3eeb604affcb3732c5b67cda13f32798320df9e772f26e073f3283b`. A real MCP call rejected a wrong claim token without changing the run revision. The valid token renewed the claim. The bounded repair report now awaits review in Titan. This is not independent approval or full v2 acceptance.

The saved database archive passed its table listing through the existing PostgreSQL container. Its copied bytes matched the saved hash. The first streamed listing returned a container connection error and was not counted as passing. The temporary copy was removed after the successful retry. No archive restore was tested. Manual container replacement does not establish automatic upgrades or schema rollback.

## Discovery query checks

Four regression cases found that malformed GET discovery queries ran field checks too early. Removed access returned 400 instead of 403. Malformed queries also bypassed the saved request count. Query parsing now runs inside the existing guarded operation call. Access and admission come first. The focused discovery and request suite passed 48 tests and 101 assertions in 8.42 seconds. A new source mutation restores the old order and must fail the unchanged tests. Complete verification remains required before this next repair can be pushed.

The public mutation scenario then passed in 72.72 seconds with 33 assertions. All 38 configured mutations caused assertion failures after passing unchanged tests. This includes the new discovery query mutation. No source was changed during those isolated mutation runs. The selected checks do not establish complete mutation coverage.

## Discovery repair checked and pushed

The complete discovery gate passed 1,325 tests and 3,240 assertions in 489.06 seconds. It matched ten snapshots. Coverage checked 147 product sources with zero line or function gaps. The checked tree was `429774783b23777fa834f20f781afbff62837604`.

Commit `20e63e9785eb50b9d425eaee838ad1cf3e132a7b` reached the review branch with normal hooks. GitHub Actions was disabled before the push. Local and remote branch heads matched.

The replacement container kept the same database and configuration folder. Its server bundle matched SHA-256 `4f3805a8ffad07a4fa9219a85731dad3dfc5cb6993233a40c084fc25c4c2ca02`. Its 40 packaged guides matched documentation SHA-256 `d0a732b91d2afcc66d2d37d79cf354dfe50c9dc2804d0371cb2339f807922f44`.

A native container check first recorded the old defect. With a one-call limit, a malformed discovery query returned 400. The next call returned 200. The new bundle returned 400 followed by 429. About stayed ready. The original settings were restored through MCP at revision ten. This remains Linux Podman evidence, not a macOS or Windows pass.

## Member management in progress

The current candidate adds versioned members, current roles, access removal, account links, saved history, and member events. Six operations share the same registry across HTTP, MCP, SDK, discovery, and OpenAPI. Dashboard forms can create and edit members and inspect saved versions. Reader and editor sessions cannot use private member controls.

The database change is additive. The first four saved schema changes remain unchanged. The new member tables are the fifth change. Tests keep an independent expected list of all five versions. The gap fixture needed a larger temporary offset to avoid colliding with the new fifth row. It still tests a missing first version.

The member checks cover repeatable requests, stale versions, foreign identities, current access, stream revocation, and account links reserved for another member. Competing owner changes use two database connections. One active owner remains. The event switch now covers catalog, run, and member streams without a restart.

One focused run passed 66 tests and 133 assertions in 8.12 seconds. Repetition then found a stall after the browser returned. The next database read did not finish. Database inspection showed idle transactions whose last statement was a telemetry insert.

Telemetry writes now reserve and release a connection from the existing pool. The same repeated browser check changed from five passes and three timeouts to eight passes with no timeouts. The passing repetition ran 56 assertions in 15.22 seconds. This evidence does not establish the vendor's internal cause or explain every earlier stall. No timeout or assertion was weakened.

A fresh private database archive contains 63,008,576 bytes. Its copied bytes matched SHA-256 `6c2696be1332342bc26cd3488f586902277a09b3478d9bada6768068f302b4ec`. The archive table listing passed in the existing PostgreSQL container. The temporary copy was removed. Restore qualification remains open.

The candidate is not yet a checked complete release. Sign-in verification, authenticated multiplayer, distributed identity, and the rest of v2 remain open. No acceptance task was closed. Full v2 remains two accepted tasks out of 274.

The expanded public mutation scenario passed in 83.41 seconds with 36 assertions. All 40 selected source mutations caused assertion failures. Two new mutations remove last-owner protection and ignore an account reservation. Build failures and timeouts did not count as kills.

Five harness snapshots then reported the expected contract change. Each adds six member tools and changes the schema hash. The other snapshot fields remain unchanged. The corrected snapshots require fresh verification. These scripted harness sessions do not establish native model choices or authenticated multiplayer.

The first member tree was `d9647ac6c108855807ad3bc71f5022fe8d2e4d42`. Its complete gate passed 1,393 tests and 3,378 assertions in 506.23 seconds. It matched ten snapshots. Coverage checked 152 product sources with zero line or function gaps. All 40 selected mutations caused assertion failures after passing unchanged tests.

Review found that the new member page was missing from the shared accessibility scan table. Two added cases scan a saved member and expanded history. They use wide light and narrow dark pages. The corrected candidate requires a fresh complete gate.

The first added accessibility run failed before opening pages. Its Node process imported a Bun-only database helper through the new member factory. Shared member inputs now live in a portable factory. Database helpers and browser checks use that same source. The failed run passed no cases and failed twelve. No browser assertion or timeout was changed.

The corrected accessibility run passed twelve tests and 57 assertions in 26.56 seconds. All eleven page, theme, and width combinations reported no scanned violations. This includes saved member controls and expanded history. Each fault check detected an unnamed button and unreadable text. Manual accessibility checks remain open.

## Account access checks

The member change is on the review branch at `09497da0`. Its complete local gate passed 1,395 tests with no failures in 521.25 seconds. The report measured 152 source files with no line or function gaps. Normal commit and push hooks passed. GitHub Actions was disabled before the push. The running container files matched the checked build. Real MCP calls checked member creation, repeat requests, updates, history, paging, and stale changes. The actual installation owner stayed unchanged. Full v2 remains unfinished.

The next candidate adds optional signed account tokens to the same server. It uses pinned `jose` 6.2.19 and public RSA or elliptic-curve signing keys. Current member records determine roles. Token role claims grant no access. Rules have saved versions, repeatable changes, history, and dashboard controls. Each rule change requires proof of a linked owner account before enabling or changing account mode. Titan saves the proved account ID, not its token. Member changes cannot remove that proved owner account before another owner is proved. Local mode keeps the installation owner available. Account mode retains the installation identity across owner transfers and restarts.

The new browser tests enable account mode, check the private cookie, sign out, sign in, and restore local mode. Desktop and narrow journeys passed after correcting the public-key field label. The shared accessibility run passed all 13 page, theme, and width combinations. A separate 30-test run checked account access, expiry, revocation, transfers, and legacy owner safety. It passed with 88 assertions and no failures in 4.69 seconds. The first account transport checks exposed an extra-field error in subject lookup. The server now passes only the two account fields. The first browser attempt failed three tests. The corrected browser run passed three tests in 5.52 seconds.

The mutation command checked 44 selected mutations and passed in 85.80 seconds. Four new mutations remove account issuer, audience, local owner, or proved owner checks. Every changed candidate still runs its own tests. Build errors and timeouts cannot count as kills. An identical built test can reuse its passing baseline during that command, based on its exact SHA-256. The member version mutation replaces the earlier owner mutation because one shared access check now guards owner safety. Full-product mutation checks remain unfinished.

The account guide is generated by its registered browser tests. It includes screenshots, an SDK example, and a Mermaid diagram. Hosted startup stays blocked. Provider login redirects, native harness sign-in, and complete performance checks remain open. The complete staged gate and the new container account checks are still required for this candidate. No full v2 acceptance task is closed by these focused checks.

The complete staged checks found test control flow outside shared factories. The transport tests now use shared loops and cleanup. Another check found encoded key text. An attempted text correction introduced a browser-only failure because it used Buffer during constant loading. The constant now uses the portable encoded value with an exact-file spelling entry. The corrected README browser run passed 25 tests and 174 assertions in 7.99 seconds. No timeout or browser assertion was weakened.

The next full run passed all 44 selected mutations in 86.27 seconds. It also exposed the old database-outage test assumption. Request authentication cannot read current rules after database loss. The HTTP request now stays refused without falling back to owner access. The health operation still reports a safe failed-database diagnostic in an already supplied identity context. Updated tests check both local and signed-account outages, the refusal response, and the diagnostic. All 16 About tests passed with 64 assertions in 6.27 seconds. The corrected candidate still requires the complete gate.

The corrected account tree passed its complete gate. It ran 1,463 tests with no failures and 3,540 assertions in 538.88 seconds. Coverage checked 159 source files with no gaps. Commit `460ac842` is on `review/titan-v2`. Normal commit and outgoing hooks passed. GitHub Actions was disabled before the push. The separate root documentation run passed 481 tests across 30 files in 394.31 seconds. The package contained all 42 registered guides. Document checks reported 106 files and no findings. Owned document links passed.

The owned server container now runs that account build. Its bundle hash is `82162d486938dd340f4bc46cf2d513ff93adfd8784ed2eb08a16f1c1bd658120`. Its documentation hash is `25dc7d03c20ecd19134ec69888185a8cae8440b8c686dcd49adc7cbd56f2b55c`. Both match the host package. Official MCP client calls passed 16 account checks. These covered distinct accounts, denied access, repeat requests, revocation, key rotation, history, and recovery. Local mode and the original owner links were restored. The host uses Linux and rootless Podman 4.9.3. This does not establish Docker Engine, Mac, Windows, or full v2 qualification.

## Access changes during requests

Review found a gap between token checks and database writes. A sign-in change could commit after the request was checked but before its write began. The next candidate carries the checked version and account in the internal request identity. Public inputs and startup configuration cannot supply that context. Each database action checks it again with current membership. Shared database locks keep checked actions ahead of later sign-in and membership changes. Policy reads also use the existing five-second query limit.

Eleven focused tests passed with no failures in 1.60 seconds. Six change sign-in settings between request checks and writes through API, MCP, and SDK. Three remove the checked account link. Two pause an actual PostgreSQL write and check that a policy change waits for its transaction. Fresh requests still succeed after a version change. Three deliberate mutations removed the version, account-link, or transaction-lock check. Each caused assertion failures after unchanged tests passed. These checks cover selected database behavior, not a complete formal proof or release. A fresh complete gate remains required for this candidate.

Two blocked policy-read tests passed with six assertions in 10.72 seconds. Each request failed after the five-second query limit. Fresh reads succeeded after the database lock was released. The complete check found an old cancellation fixture targeting the earlier membership query. The fixture now targets the current query. Its tests also require a measured wait before failure. The corrected cancellation run passed five tests with eleven assertions in 12.69 seconds. The corrected tree still requires a fresh complete check.

The full run also found unloaded documentation images, followed by fixture timeouts and unavailable guides. The browser check now waits for each image to finish loading within its existing timeout. It still requires a nonzero image width. The focused documentation run passed all 16 tests with 94 assertions in 29.66 seconds. This does not establish that the full-run failure sequence is resolved. The complete corrected run must pass before this candidate is committed.

That full run ended with 1,449 passing tests, 28 failures, and four errors in 570.38 seconds. Coverage found one file with three missed lines. A timed-out tamper test could leave a changed documentation path in the shared process. Later tests then read the wrong guide folder. Tamper checks now use a separate server process with its own configured folder. They do not change the parent process environment. The corrected documentation run passed all 16 tests and 94 assertions in 29.17 seconds. Types and formatting also passed. All image, tamper, permission, and coverage checks remain required in the next complete run.

## Request access repair checked and pushed

The corrected tree was `b036ea7a37cab04edeeb2b93c9cf3b163e3dcb0a`. Its complete gate passed 1,477 tests and 3,561 assertions in 564.84 seconds. It matched ten snapshots. Coverage checked 159 source files with no line or function gaps. All 47 selected mutations caused assertion failures after passing unchanged tests.

Commit `56349a47` reached the review branch with normal hooks. GitHub Actions was disabled before the push. Local and remote branch heads matched. The root guide run passed 482 tests and 1,751 assertions in 404.85 seconds. Its package contained all 42 registered guides, with none missing or extra. Source documentation checks and owned links passed.

The actual replacement container matched the checked bundle and guide hashes. Its bundle hash was `f79e743c808608e007b87af087cfb6e0346eb4824af090c8fb6724b7bcee47ff`. Its guide hash was `950d7c01b0bc3306a4135082ad546c31424cbcd535635f6419493aee1817fa1c`. Official MCP calls passed all 16 account checks. Refused actions required an actual access-denied code or HTTP 403. Local mode and the original owner links were restored.

Titan saved the implementation report and marked it as awaiting review. This is not independent approval. The running pair remains one server and one PostgreSQL database on Linux Podman. Request race tests used real PostgreSQL source fixtures. The packaged container check did not inject those races. Manual replacement does not prove automatic upgrades. Full v2 remains incomplete, with two accepted tasks out of 274.

## Bounded parallel checks in progress

The base mutation group took 89.47 seconds in the complete run. Its existing command limit is 90 seconds. The next candidate runs at most two source groups at once. Each group keeps its own temporary folder, unchanged baseline, and complete mutation list. Changed mutants still run separately. No timeout or scoring rule was weakened.

The shared helper starts work only when a place is free. It keeps result order, stops new work after failure, and waits for active work before rejecting. Sixteen focused cases passed with 36 assertions. Five broken helper rules each caused assertion failures after unchanged tests passed. These cover eager starts, skipped cleanup waits, replaced errors, lost empty errors, and new work after failure.

On this host, the earlier two-group command then passed in 65.75 seconds. Its base group took 57.31 seconds. The request access group took 7.84 seconds. This is one local comparison, not a complete performance report. The expanded three-group command and complete gate remain required for the new candidate.

Review also found that the startup guide still claimed four database versions. Its tests actually required six. The generated text now uses the checked run results for that count. The current guide must be generated again before packaging.

The expanded command passed six tests and 62 assertions in 69.05 seconds. Its base group took 59.69 seconds. Three command fixtures refused a failed baseline, a surviving mutation, and a failed build. None claimed a kill or changed its source. The build fixture first found a raw compiler error. The runner now returns its checked build-failure message when the compiler rejects. All three refusal cases then passed.

Typed report parsing also found widened expected values and an imprecise process-stream type. The fixtures now use the shared result constants and the checked process type. Type checking then passed. This does not turn a failed check into a mutation kill.

Further review found that a caller could change the input list while work was queued. The helper now copies its bounded input list before starting actions. Eighteen focused tests passed with 38 assertions. All six broken helper rules then caused assertion failures. The new rule catches later additions and replacements. A fresh complete gate remains required after this correction.

## Bounded work checked and pushed

The complete gate passed 1,499 tests and 3,628 assertions in 537.70 seconds. It matched ten snapshots. Coverage checked 162 source files with no gaps. The exact tree was `db5350f72477b6c513fd4ac9a16d8cf9cbba77dc`. All 53 selected mutations caused assertion failures after unchanged tests passed.

Commit `303c2e1c` reached the review branch with normal hooks. Actions was disabled before the push. Local and remote branch heads matched. The root guide run passed 486 tests and 1,780 assertions in 377.15 seconds. Its package contained all 42 registered guides, with none missing or extra.

The replacement app container matched the checked bundle and guide hashes. Its bundle hash was `d0d8294ab74dbd7ff278da8ffb0d2769cf4e6473bfc94768b8432bb0b28ffab7`. Its guide hash was `3f0ac0c0b7254b0038a24d8ffe40ba9db8a733653e6072e05f785ef592ed27a1`. Official MCP calls passed all 16 account checks. Local mode and the original owner links were restored. Titan saved the implementation report as awaiting review. This manual replacement does not prove automatic upgrades or complete v2 acceptance.

## Complete guide packaging in progress

Review found that preview packaging could silently skip missing or changed guides. It could also include an image because another guide had checked it. The next candidate requires every registered guide. Each used image must match the record for its own guide. Unused images stay out of the package. Duplicate guide identifiers and output paths are refused. Linked private inputs remain refused. The existing byte limits remain unchanged.

Installation fixtures now declare complete isolated guide lists. They no longer depend on which root guide tests have already run. The owned producer list still has all 42 entries. The full test command checks their complete package after tests and coverage pass. This does not grant release approval.

The first focused run passed 67 tests and 186 assertions in 34.68 seconds. Expanded guide and command-order checks passed 50 tests and 88 assertions in 12.87 seconds. Cases covered size limits, Markdown references, shared images, and unchanged earlier archives after refusal. A type check found a readonly expected array. The expectation now copies that array before comparison.

Five deliberate packaging changes each caused assertion failures after unchanged tests passed. They removed source, output, or image checks, skipped registered guides, or removed the total size limit. The public package check also refused the root guide set after its inputs changed. A fresh complete gate and regenerated guides remain required before this candidate is committed or packaged.

The next complete run passed 1,532 tests and 3,671 assertions in 543.24 seconds. Coverage checked 162 source files with no gaps. The new final package check then refused an image that did not match its guide record. The complete gate failed. No commit or push was made for that candidate.

The installed About guide had relied on images captured by a later browser scenario. Its own installation scenario now captures both screen sizes before saving the guide. It uses separate image names so later health tests cannot overwrite those captures. Guide generation checks each referenced image before saving its output. It no longer ignores missing images. The dashboard guide now names the scenario that creates its referenced images. Fresh focused and complete checks remain required.

The next complete gate failed during guide generation. It passed 1,531 tests and failed one test in 551.93 seconds. Coverage still had no gaps across 162 files. The report guide was saved before its wide-screen image existed. It now waits for both browser cases to pass. No missing-image check was removed.

Image-serving tests found three missing guide-owner mappings. Valid images were refused, while a different guide could supply their image check. Two positive cases and two negative cases failed before the repair. All 13 source-documentation cases passed after the repair. Two deliberate mapping changes then caused assertion failures. The expanded documentation group now has seven mutations.

The combined report and source-documentation run passed 32 tests and 82 assertions in 4.87 seconds. Both report screen sizes passed. A fresh complete gate remains required. Full v2 is still incomplete.

## Complete guide package checked and pushed

The next complete gate passed 1,537 tests and 3,684 assertions in 552.64 seconds. It matched ten snapshots. Coverage checked 162 source files with no gaps. All 60 selected mutations caused test failures after unchanged tests passed. The exact tree was `f64ddf0dd242b5a838cceee813650209256aa2f8`.

Commit `6cc8584b` reached the review branch with normal hooks. Actions was disabled before the push. Local and remote branch heads matched. The serial root guide run passed 505 tests and 1,821 assertions in 387.43 seconds. The package contained all 42 registered guides and 24 referenced images.

The replacement app matched the bundle and guide hashes. Its bundle hash was `0797b07a0d08a68751a497fd56af03746aa843468b5cbbd4072318e6ccf70bc0`. Its guide hash was `ccb52468081209e595db9a4a51d34fd9fb03c4e3596cb9639597e9fb858f1c77`. HTTP checks matched all 42 pages against their packaged text and all 24 images against their byte hashes. Official MCP calls passed all 16 account checks. Local mode and the original owner links were restored.

The earlier bounded work turn ended before its time limit. Its report recorded the pending container checks and was cancelled. A new turn recorded the completed checks and now awaits review. This is not independent approval. Linux Podman and manual replacement do not establish automatic upgrades or other host qualification.

## Item writer checks in progress

The next candidate adds explicit writers to all seven catalog types. Only the first author can change sharing or move an item. Knowledge keeps its first owner. Workspace roles still restrict writes. Reading requires access in both the current and requested versions. A removed writer cannot replay an earlier write while keeping reading access.

A private backup was saved before database change seven. Its size was 99,756,757 bytes. Its hash was `d67db2d5baf70eff87f74641bcda352d4e5d97e902aaf4b9f62f98db8d96a93b`. The copied hash matched. PostgreSQL listed its 83 archive entries without error. A restore has not been tested for this backup.

The installed SDK and migration run passed 44 tests and 74 assertions in 29.74 seconds. Node and Bun checked writers for all seven catalog types, including events and removed grants. Two upgrade cases preserved stored text, hashes, and the first six database change records. The new optional writer field did not rewrite old content.

The privacy and writer run passed 83 tests and 136 assertions in 23.91 seconds. It included wide and narrow dashboard edits by another user. Sharing and project changes by writers were refused. Four database races checked new edits and repeated requests while grants were removed.

Five deliberate writer defects each caused test failures after unchanged tests passed. Removing the item lock first survived the new-edit tests. The added repeated-request race exposed it when reading access remained. No build error or timeout counted as a kill. A fresh complete gate and container checks remain required for this candidate. No additional v2 task is accepted by these focused checks.

The next complete run passed 1,604 tests and failed five tests in 581.69 seconds. Coverage checked 163 sources with no gaps. All five failures were stale harness contract hashes after the writer field was added. The reviewed snapshot changes replace only those hashes. All behavior and snapshot checks remain enabled. This failed run did not permit a commit or push. The corrected tree requires a fresh complete run.

## Item writer checks passed and pushed

The corrected complete gate passed 1,609 tests and 3,792 assertions in 582.09 seconds. It matched ten snapshots. Coverage checked 163 sources with no gaps. All 65 selected mutations caused assertion failures after unchanged tests passed. The checked tree was 63871c872a17fdfffbdbb70b5f0200c977e49304.

Commit d4d93c0d reached the review branch with normal hooks. Actions was disabled before the push. Local and remote branch heads matched. The serial root guide run passed 565 tests and 1,917 assertions in 416.69 seconds. The package contained all 42 guides and 24 images.

The replacement app matched the checked bundle and guide hashes. Official MCP calls passed writer checks for all seven catalog types. Original owner links and local access settings were restored. Cleanup reported no failures. HTTP checks matched all 42 guide pages and 24 image hashes. Titan saved the implementation report as awaiting review. This is not independent approval or full v2 delivery.

## Test data cleanup and telemetry index checks

Test fixtures now remove only workspaces they created. Shutdown follows the current server after a test replaces it. Cleanup tries every resource and reports failures. Repeated close calls share one result. Extra workspaces are bounded and tracked. Command fixtures remove their own data after child processes stop. Catalog database cases use separate schemas and remove them after testing. Neighboring records remain intact.

The corrected focused run passed 73 tests and 287 assertions in 74.07 seconds. It covered normal cleanup, injected shutdown failures, an already closed database, and a replacement server. Package guide output requires passing cleanup checks. The first run failed six inspection assertions because its array parameter was encoded incorrectly. Separate finite parameters fixed those assertions. No assertion was removed.

A measured workspace read took 988.354 milliseconds before the index. Its query plan used a parallel table scan. Deleting the same test workspace took 806.064 milliseconds. The telemetry table occupied 555,679,744 bytes. These measurements came from the private fixture-close profile on this Linux Podman host. They are not a complete performance report.

A fresh backup was saved before database change eight. Its size was 107,416,683 bytes. Its hash was c432cf37adfcf3ea3dcc9db4a5a17f1eb7ef94b101dcee49c8d2a76107b115db. The copied hash matched. PostgreSQL listed 83 archive entries without error. A restore has not been tested for this backup.

Database change eight adds a telemetry index on workspace and sequence. The first seven change records stay unchanged. Nineteen migration tests passed with 74 assertions in 16.50 seconds. Old telemetry text and timestamps stayed unchanged. Name conflicts and blocked tables refused the change without advancing its history. Retrying after the obstruction was removed succeeded. The fresh complete gate remains required.

After migration eight, the same workspace query used an index-only scan and took 0.022 milliseconds. Deleting its test workspace took 11.42 milliseconds. The table and its indexes occupied 607,125,504 bytes. The index adds storage and write work. These are individual before-and-after measurements on the same host, not latency guarantees.

The first complete check stopped at spelling. It found two PostgreSQL field names in the new index inspection. Those exact technical terms were added to the checked word list. No file was excluded. Type checks, ownership checks, and formatting had passed before this failure. A fresh complete run is required.

The next complete run passed 1,621 tests and 3,837 assertions in 600.61 seconds. Coverage checked 163 sources with no gaps. Its tree was c8f788bf8d0c770d707864003eb446127b15abcb. This result excludes later file startup cleanup changes and cannot approve that expanded candidate.

The broader review found that file-based startup tests also left new workspaces behind. Source and child-process cases now remove their exact workspace after shutdown. Their tests query the database afterward and require absence. Command cleanup tries all close and file-removal steps even after a failure. A new case also injects both server and telemetry shutdown failures.

The expanded focused run passed 38 tests and 231 assertions in 7.61 seconds. Both local and container configuration paths passed. Package guide output now requires these startup cleanup checks. Types and formatting passed. The expanded candidate still requires a fresh complete gate.

Two deliberate index defects caused assertion failures after unchanged tests passed. One removed the index. The other moved workspace behind sequence. The public mutation command returned success only after both defects were caught. These cases are now required before the mutation guide is generated. They do not prove complete performance qualification.

## Cleanup review push and failed guide run

The expanded complete gate passed 1,625 tests and 3,867 assertions in 616.64 seconds. It matched ten snapshots. Coverage checked 163 sources with no gaps. The checked tree was cd1feb95468459c1ee10e978e56ebc2190c80eac. An earlier unchanged run failed one lifecycle hook after five seconds. Its exact source was lost from truncated output. That failure remains unexplained.

Commit c945a972 reached the review branch with normal hooks. Actions was disabled before the push. Local and remote branch heads matched. This result did not complete v2.

The next serial guide run passed 569 tests and failed one. It stopped mutation scoring after a child process timed out. Fixture workspace counts grew from 42,255 to 42,257. Their exact ownership records were not retained, so no broad deletion was attempted. The failed run blocked package installation. The installed container still uses the earlier writer build.

## Correct mutation scoring before installation

A request-limit test waited for an open event stream before checking its response status. When a mutation removed the request limit, the stream stayed open. The test now cancels the response body before checking status.

The earlier scorer rejected process signals but could count test timeouts or runtime errors as kills. Earlier mutation totals therefore did not establish that every kill came from an assertion. The corrected scorer rejects test and hook timeouts. It requires each failed test to match an assertion failure and refuses unhandled errors.

Bun prints rejected-promise assertions differently from other assertions. It also prints nested errors within assertion values. Initial stricter checks rejected these valid assertion reports. Those failed checks did not generate a guide or qualify a package. The correction uses the observed assertion forms and failed-test count.

One writer mutation removed the only type information for a database parameter. PostgreSQL then rejected the query before testing access. The corrected mutation retains the parameter type while bypassing the writer check. All five writer mutations then caused assertion failures. This replaces the earlier false kill.

Seven refusal cases passed with 35 assertions in 1.96 seconds. They cover a failed baseline, a surviving mutation, a failed build, test and hook timeouts, a runtime error, and mixed assertion and runtime failures. The complete candidate and installed container still require fresh checks.

The corrected mutation guide scenario passed 13 tests and 88 assertions in 109.26 seconds. All six registered groups passed. Fixture workspace counts stayed at 42,257 before and after the run. Types, lint, source checks, and strict OpenSpec checks passed. This focused result does not qualify the installed container or full v2.

## Project spaces and connection checks in progress

Full v2 is incomplete. Two of 274 tasks remain accepted. This batch does not accept another task.

The candidate adds project authoring, members, saved versions, connection selection, and explicit item grants to projects. The same registry serves API, MCP, SDK, and dashboard paths. Each harness installation gets a stable connection ID. Two harnesses can select different spaces under one user. Selecting a project does not share its private items.

Database change nine imports existing project tags without rewriting saved catalog or run records. Separate schema tests check interrupted changes, refused imports, and retries. The installed application and public database still use change eight. Change nine has not been installed there.

Tests now use a restricted role and schema inside the same PostgreSQL database. The role cannot write public tables. The setup command checks its ownership mark before reuse. No extra database, server, or container was added.

The first full diagnostic run passed 1,674 tests and failed 31 tests. It also reported one error. It took 680.02 seconds. Coverage reported 11 gaps across 173 source files. This failed run did not permit a commit or release.

Repairs address old project fixtures, revoked MCP requests, migration expectations, and a checked-source size limit in the formal test. The formal command then passed, including all five weakened rules. The isolated npm SDK journey passed in Bun and Node. Both clients checked project selection, separate connections, events, removed access, and stale requests.

Five project mutations caused assertion failures. One first survived because history lacked a removed-share test. The added test caught that defect. All base mutations also caused assertion failures after adding a disabled-stream case. Build failures, runtime errors, and timeouts do not count as kills.

The next run passed all 1,737 tests with 4,074 assertions in 723.55 seconds. Its command still failed coverage. A project dashboard error path lacked a check. Two new failure cases check its status and prevent internal error text from reaching the page.

A same-server test uses signed accounts through API, MCP, and SDK. It checks private connection selection, explicit project sharing, removed members, and recovery. The focused run passed 31 tests with 90 assertions in 12.07 seconds. This includes both dashboard error cases. Types, flat test structure, and code size checks passed.

The documentation package check passed with 43 guides and 5,389,677 bytes. The earlier stale mutation guide receipt blocked packaging until its scenario passed. No receipt check was removed.

The complete staged checks remain required before the review push. Project connection controls, full project activity views, and the remaining product scope still need work. These results do not prove federation, automatic upgrades, other host systems, or full product acceptance.

## Project connection recheck on 5 December

The focused command passed 125 tests and 347 assertions across seven files. It checked browser authoring, signed accounts, separate harness contexts, project controls, and competing writes. The command exited one because the selected files do not meet whole-product coverage. Types, lint, hook configuration, and specification checks passed.

The complete staged gate then refused a spelling term in the browser fixture before running tests. The fixture now uses Playwright's default page-load wait after a successful save response. The page must still show its saved item. The existing time limits remain unchanged. Types and spelling passed after this correction. A fresh complete gate remains required.

## Query result ordering and runtime update

The next normal commit checks failed. The complete staged run passed 1,749 tests and failed two tests in 742.63 seconds. Coverage found no gaps across 173 sources. README cleanup exceeded five seconds. A script authoring browser case also failed. No project commit or push followed.

A diagnostic run then caught a PostgreSQL result decoding error and stalled queries. It passed 1,746 tests and failed 12 tests in 808.01 seconds. It reported two errors. This run used a private error probe and does not qualify the product.

[Bun issue 33665](https://github.com/oven-sh/bun/issues/33665) records the same decoding error. [The merged fix](https://github.com/oven-sh/bun/pull/33627) corrects query result ordering. Its reproduction also stalls later queries.

The local regression sends three concurrent queries through one connection. It checks each result against its caller. It also checks two SQL errors and later recovery. Bun 1.3.10 timed out in all four cases. Bun 1.4.5 passed all four cases with eight assertions in 79 milliseconds. These checks use read-only queries in the existing test database.

The candidate pins Bun 1.4.5 for package tooling, installation and the container image. Its type declarations and retained license texts were updated. The downloaded Linux archive matched the release checksum. No system runtime was replaced. The installed Titan container still runs its earlier build.

OpenAPI generation now builds each operation contract once for both route versions. Each server keeps one lazy copy of its schema document. Access checks still run for each request. Package guide tests consume response bodies before closing their server.

The expanded focused run passed 108 tests and 316 assertions in 23.70 seconds. It covered discovery, script and template authoring, connection controls, hook ordering and SQL result ordering. Full commit checks and installed container checks remain required. These results do not accept full v2.

## Readiness and runtime checks on 5 December

Startup fixtures no longer assume that the first output chunk contains the full readiness message. A shared reader waits for that message. It retains at most 65,536 bytes and releases its stream lock on success or failure. Existing process and test time limits remain unchanged.

Six regression cases passed. They check split messages, early end of output, and output above the byte limit. The command, file startup, installed lifecycle, dashboard process, and portable documentation fixtures use the same reader. Types and lint passed. Selected file startup, command, portable documentation, and package guide cases also passed. Their command still failed because selected tests cannot establish whole-product coverage.

A separate existing commit hook finished without accepting a commit. Its full run passed 1,765 tests and failed eight tests in 726.15 seconds. It also reported one unhandled error. Failures covered local origin settings, transport cancellation, and event stream capacity. Coverage reported gaps across 22 source files. The readiness changes were not part of that snapshot. These failures require repairs and another complete gate before a push.

## Installed client checks on 5 December

The installed `titan doctor` command still describes the legacy harness. It lists Codex and Claude SDK backends as experimental. The tools connected to this session also use the legacy interface. Neither result checks the new v2 candidate.

The separate v2 server and PostgreSQL containers are running under Podman. The server exposes its loopback endpoint on port 7734. Its about and capability routes replied successfully. The about reply reports version `0.2.0-alpha.1`, a reachable database, and no recorded activity export failures.

A separate check used the official MCP SDK to connect to that endpoint, list tools, and call about. It found 35 tools, including run creation. Project tools were absent. This checks the earlier installed server only. It does not qualify the current project candidate, migration nine, harness profile installation, or full product delivery. No harness profile, application container, or saved installation setting was changed by these checks.

## Published URL contracts on 5 December

The malformed URL repair introduced a contract defect. Its schema pipeline kept runtime checks but removed the URI format and issuer length from published JSON Schema. A serializer check confirmed this loss in the review candidate. Refreshing harness snapshots would accept the defect.

The isolated repair checks that a URL can be parsed before reading its fields. It keeps the original URL schema and length limit. It covers identity issuers, SDK origins, saved and bootstrap database addresses, local database settings, and container origins.

There are 22 new regression cases. They check published metadata, membership input and output contracts, and checked refusal of malformed values. All passed within a selected run of 76 tests and 201 assertions in 51.01 seconds. All ten harness snapshots passed without changes. The command still failed whole-product coverage, which selected files cannot establish.

Four project creation cases check matching project and private spaces and refuse foreign or missing project fields. They passed with existing item cases: 25 tests and 25 assertions in 3.82 seconds. A new mutation removes the selected-project guard. The tests caught it through assertion failures. All eight project mutations were killed by the existing mutation command. These repairs do not accept a task or qualify full v2.

## Code rules and test layers on 5 December

The quality checker excluded tests and delivery scripts from its product file filter. That exclusion has been removed. The same size and decision limits now apply across apps, packages, testing, and tooling/scripts. A new structure checker also enforces checked file and declaration names and two nested control levels. Repairs reduced the largest checked function to 46 statements and 19 decision points. The observed scan covered 526 files and 3,225 functions. No limit was raised.

The QA plan names every layer requested by the owner. Its strict schema and hook check reject missing layers, commands, and test files. The plan binds each layer to current fixtures and states its limits. Seeded request tests check retries, changed input forms, malformed requests, and mixed operation sequences. These checks do not prove complete ingestion, distributed faults, or whole-server performance.

The generated quality guide explains commands, hook checks, cached results, and autonomous work records. Its producer and registry tests passed 13 tests. A focused mutation, harness, and structure run passed 39 tests and 225 assertions in 210.04 seconds. All ten existing contract snapshots passed. The cursor mutation now matches the extracted stream helper. Timeouts and runtime errors still cannot count as killed mutations.

The hook order also needed repair. Lefthook deferred its automatic staging until after the snapshot check. The new preparation script stages only its selected checked outputs before that check starts. It refuses selected unstaged edits and links. README generation stages only its declared outputs after passing scenarios. Temporary Git repositories and README guard cases passed 26 tests. These fixtures do not replace the complete normal hook run.

Moving the v1 records introduced a documentation error. Dashboard image and page URLs became local relative paths. Those URLs are restored. A new early hook check rejects changed guide image paths. Its positive and negative cases passed nine tests. The affected end-to-end guide producers still require another run.

The current full run is diagnostic and has failures. Boundary changes arrived after its test inventory loaded, so it does not check one frozen candidate. No commit, push, installation, task acceptance, or full v2 delivery follows from it. The final normal hook must check the complete staged snapshot. The remaining product requirements stay mandatory.

## Storage byte checks on 5 December

The qualification checkout added an uncommitted `@titan/storage` package. That foundation is now in the review checkout. It contains byte writes, stored-byte checks, and checked Linux directory access. Constants, messages, and Zod contracts remain in their owning packages. The package is not connected to the running Titan service.

Writes use one bounded buffer and await partial file writes. Incoming transport chunks can exceed that buffer size. The writer splits them into bounded writes. An earlier implementation refused those valid chunks; this review found and fixed that error. Bytes beyond the declared size are refused before file writes. Checksums and final byte counts must match. Filesystem failures use central errors without private paths.

Stored-byte inspection reads the saved file through a bounded buffer. It refuses changed bytes, truncation, and closed files. Stream cancellation releases the reader lock, including when source cancellation rejects or never settles. Deadlines use a monotonic clock and clear their timers. A pending filesystem call must settle before file cleanup can finish; these checks do not prove a hard interruption of kernel I/O.

Directory access walks from an open parent descriptor and refuses symbolic links at each component. The checks include replacing the selected folder after it opens. Access remains on the original folder, and the outside file stays unchanged. Root syntax refuses traversal, relative paths, duplicate separators, and control characters. Missing directory safety flags fail validation. This implementation uses Linux descriptor paths and does not establish other platform behavior.

The [Node filesystem reference](https://nodejs.org/api/fs.html) defines the file flags and partial-write result. The [Linux open reference](https://man7.org/linux/man-pages/man2/open.2.html) explains why directory descriptors protect against pathname changes. The implementation and local tests apply those contracts; they are not a claim of whole-system security.

The latest serial run passed 51 tests and 122 assertions across three files in 115 milliseconds. The artifact mutation command killed all seven mutations through assertions after passing unchanged baselines. It checked checksums during receipt and stored-byte inspection, final size, bounded writes, excess-byte refusal, source buffer copies, and symbolic link refusal. No timeout or build failure counted as a kill.

Typecheck, formatting, unused-code checks, flat tests, schema ownership, asynchronous file access, and bounded promise checks passed their observed runs. The review quality check scanned 549 owned files and 3,333 functions. Naming, depth, and complexity gates passed with unchanged limits. These are static gate results, not a complete frozen-tree gate.

The review checkout then passed 75 tests and 364 assertions in 3.47 seconds. These included package guide generation, storage behavior, SDK, MCP, HTTP, and telemetry checks. The generated package README separates its storage foundation checks from the service journey. The service journey does not execute artifact operations.

The registered mutation guide producer passed all 16 tests and 92 assertions in 149.04 seconds. Its eight command groups include the new artifact group. The public command checks fresh source hashes and assertion failures before generating its guide. Group time limits stayed unchanged.

The README check first refused a missing required heading. The source heading was corrected, and the producer generated the page again. That run passed 24 tests and 242 assertions in 3.47 seconds. The README gate then reported zero failures across 12 packages. Spelling checked 948 files with zero issues. Four source and output documents passed plain checks with zero findings. Document formatting and strict OpenSpec validation also passed their observed runs.

Storage tasks remain open. Registered roots, overlap checks, database records, durable upload sessions, quotas, range downloads, S3, restart recovery, and client controls still need delivery. Full storage guides remain required. No storage operation is installed, committed, pushed, or accepted by this foundation work.

## Opaque file access and full-suite check

The local adapter now creates files under UUID keys with exclusive creation and private permissions. Revision reads open files for reading only. Both paths refuse symbolic links, hard links, directories, and path input. They use the open root descriptor even after its original path changes. These private helpers do not grant access or mark a transfer ready.

The package guide producer now checks object writes, stored bytes, read-only access, and link refusal before output. The combined guide and mutation producer passed 44 tests and 358 assertions in 155.29 seconds. All 11 storage mutations caused assertion failures after passing baselines. These include removed exclusive creation, link refusal, and read-only access. No build error or timeout counted as a kill.

The complete offline run passed 2,033 tests and ten snapshots across 142 files in 704.60 seconds. Installed Codex, Claude Code, and Antigravity clients used local model fixtures. This evidence does not establish live provider use or complete self-development. No paid inference was required.

That command failed its coverage gate. It reported 12 findings across 11 source files. A first attempt also lacked the required proof toolchain setting. That attempt was stopped and did not complete verification. The complete run used the existing pinned Dafny toolchain. Its log is `.titan-delivery/artifact-objects-full-tests.log`.

New fault cases then checked invalid read progress, cancellation rejection, and cleanup failures using real files and controlled fault injection. The storage report covered all 254 executable lines and 29 functions across seven source files. Its focused coverage command still exited with failure because other loaded packages were not fully covered. This is scoped storage evidence, not a passed full-product gate.

The final storage test run passed 85 tests and 219 assertions in 158 milliseconds. Seven other source files still had coverage gaps in the full run. They cover workflow input and claim guards, dashboard selection and document checks, run paging, event cancellation, and secure project cookies. The complete gate must run again after those repairs.

No new commit, push, installed candidate, storage task acceptance, or production readiness follows from these checks. Registered roots and durable upload records are the next storage implementation work. The complete remaining change stays mandatory.

## Workflow inputs and dashboard checks

The next review found two defects in existing behavior. Repeated references could exhaust the workflow input limit with only three unique inputs. Run pages could show more than twenty rows and omit the next page link. Both defects were reproduced before repair.

The workflow now counts each pinned input once. It accepts 127 and 128 unique inputs and refuses 129 and 130. The limit remains 128. Run pages request one extra row, show at most twenty rows, and link from the last visible row. Tests check empty pages, full pages, and two pages without missing or repeated runs.

New cases check expired queued claims, participant cancellation, and project changes before a repeated start request. Browser cases check Enter, repeated search clicks, and unrelated input. Documentation cases refuse changed source, output, receipts, redirected roots, unregistered images, and missing manifests. Stream cases stop at a settled timer boundary and prove that another stream can use the released capacity.

The affected coverage run passed 124 tests and 187 assertions in 31.01 seconds. Its command exited with failure because other loaded product modules lacked complete coverage. This is focused evidence, not a passed full gate. The original complete coverage gaps still require a fresh complete run.

Five new mutations check unique input limits, nested inputs, visible page size, and the next page. Two producer attempts failed at the unchanged ninety-second base group limit. Those timeouts did not count as killed mutations or passing guide evidence. Run boundaries and durable run guards now have separate registered groups. Every original mutation remains required. No time limit increased.

The complete producer then passed eighteen tests and 97 assertions in 189.67 seconds. The base group finished in 51.73 seconds. Every group must pass before the guide is generated. The report checks also compare every base target with its current source hash. The authored mutation guide passed its plain language check with zero findings.

Type checking, Biome, package boundaries, schema ownership, flat tests, structure, bounded promises, asynchronous file access, and unused code checks passed. Spelling checked 964 files with zero issues after identifier repairs. OpenSpec strict validation passed. These checks do not establish complete specification compliance.

At this checkpoint, the candidate had not passed the frozen-index hook, been committed, or been pushed. The installed v2 server remains an older build. This batch used repository tools rather than Titan MCP. Installed self-development and rolling release acceptance remain open. No task was marked complete.

The first commit attempt passed README generation with 42 tests and 297 assertions. Snapshot checks then passed through package policy, including the lease proof. The license gate blocked the commit because the notices held the previous lockfile hash. Regeneration changed only that hash. No license text or policy was removed. The full runtime and coverage gate had not started when this hook stopped.

## Current claim checks and commit gate

The second normal commit hook finished its complete offline test run. It passed 2,092 tests and ten snapshots across 147 files. The run made 4,839 assertions in 756.63 seconds. Installed client cases used local vendor fixtures. Live provider use remains untested.

The command failed because one claim guard line lacked coverage. All other source coverage findings from the earlier run were closed. The hook blocked the commit. No new commit or push followed that run. Its log is `.titan-delivery/v2-integrated-commit-retry.log`.

New HTTP cases claim queued and expired steps at the current revision. Three refusal cases use running, reported, and missing steps at that same revision. Refused claims must retain the saved run unchanged. The focused run passed 32 tests and 34 assertions in 4.48 seconds. Its coverage file records three visits to the missing guard line. That focused command still failed coverage for other loaded packages. It is not a full gate pass.

A new mutation removes the active step expiry check. The claim cases detected that broken rule. The public run guard mutation command then passed all ten mutations. Each kill required an assertion failure after a passing baseline. Type checking and the three changed code files passed their checks. No check or time limit was weakened.

The candidate remains on `review/titan-v2`. Full frozen commit checks must pass before this increment can be committed and pushed. OpenSpec remains at two accepted tasks out of 274. These repairs close no whole task. Installed self-development, rolling release, and the remaining product journeys still require delivery and acceptance.

## Full source pass and remaining coverage decision

The third normal commit hook passed 2,097 tests and ten snapshots across 147 files. It made 4,844 assertions in 779.54 seconds. The product coverage checker reported zero gaps across all 187 product sources. All preceding static checks, formal checks, notices, README checks, and specification checks passed. The hook still failed because its test command returned exit code one. No commit was created. Its log is `.titan-delivery/v2-integrated-commit-final.log`.

The written coverage rule names product sources. Bun also applies its configured 100 percent threshold to loaded test factories and tooling. Its threshold applies with the LCOV reporter, which saves source coverage records. The product checker did not report these other gaps. The snapshot cleanup then removed that run's coverage file. This mismatch needs a scope decision before any gate changes.

A small coverage probe passed all 15 tests but returned exit code one. Its text report exposed uncovered test helpers and tooling alongside loaded product files. This is diagnostic evidence, not a complete source pass. The coverage checker now also prints gaps outside product sources. Its product failure rule remains unchanged. Formatting and type checking passed. Checking an older local coverage file still failed; that file is not evidence for the latest candidate.

The owner was asked to choose the enforced scope. The choices were all loaded product, tooling, and test factory code, or the written product-source rule. No threshold, exclusion, or failure rule changed while that question remains open. Do not retry the full hook until the scope and remaining failures are resolved. No push or main promotion is ready. OpenSpec remains at two accepted tasks out of 274.

## Streamed coverage checks and root boundaries

The existing strict coverage policy stayed unchanged while the scope question remained pending. New reader cases reject duplicate records, invalid counts, missing fields, and excess input. Lazy generators check the record, line, and line-size boundaries. They do not build a million-line array. The focused run passed 41 tests and 47 assertions in 1.04 seconds. Its report covered all 154 lines and 13 functions across the reader and its factory. The command still failed coverage for other loaded code.

The local storage package now reads directory identities through open handles. Device and inode values remain exact decimal strings, including values above JavaScript number precision. An inode is the file system's number for a file or directory. The [Node file-stat contract](https://nodejs.org/api/fs.html) describes its big integer option. Tests inject large identities into real directory handles to check exact conversion. They do not establish that this host created those large inode values.

A bounded parent walk now checks whether two opened roots are identical or nested. It checks both directions and keeps the caller's handles open. Cases cover sibling folders, shared name prefixes, deeper siblings, moved folders, replaced paths, invalid descriptors, and excess ancestor visits. The checks use current open directory identities rather than a saved path comparison.

The updated storage run passed 104 tests and 265 assertions in 181 milliseconds. Its report covered all 303 executable lines and 37 functions across eight storage sources. That focused command still failed coverage for other loaded code. All 17 registered storage mutations caused assertion failures after passing baselines. Six new mutations remove root guards or round identity values. The first command used an invalid group name and did not run mutations. The corrected public command was `bun run test:mutation artifact-storage`.

The registered package guide producer passed 32 tests and 286 assertions in 3.43 seconds. It checked separate roots and refused nested roots before generating the storage README. The page lists the helpers and their remaining limits. README checks found zero failures across 12 packages. Spelling checked 968 files with zero findings. Type, unused-code, schema, package boundary, structure, quality, flat-test, bounded-promise, and asynchronous file checks passed their observed runs.

These helpers do not reserve roots or prevent another process from moving them. Complete mount alias checks, registration locking, approved root settings, database records, uploads, recovery, container persistence, and client journeys remain open. No storage task is accepted by these checks. The full commit hook has not run after these edits. No new commit, push, main promotion, installed candidate, or self-development acceptance follows from this batch. The full goal remains active.

## Artifact index and migration checks

This batch adds artifact metadata reads and database change ten. It does not complete artifact delivery. OpenSpec task 32.1 stays open. Root registration, file retention after container replacement, and installed transfer journeys still need implementation and checks.

The index stores user or project ownership, roots, file details, revisions, checked sizes, and checksums. Composite foreign keys bind each revision to an artifact and root in the same scope. A foreign key checks that a referenced record exists. Deferred checks let one transaction insert the artifact and its revision together. A ready artifact must point to a ready revision when that transaction ends. The [PostgreSQL constraint guide](https://www.postgresql.org/docs/18/ddl-constraints.html) describes these database rules.

`Catalog.artifacts` provides bounded root and metadata pages, individual reads, and ready revision reads. Each query checks current workspace membership and the selected project. Private folder paths and object keys stay out of public result schemas. These methods are not yet registered as HTTP, MCP, or SDK operations. The tests seed metadata directly. They do not prove that the matching file exists or that an upload completed.

| Work               | Evidence                                                                                                                | Remaining work                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Scoped index reads | User and project reads; cross-user and cross-workspace refusal; revoked membership; removed and archived projects       | Complete filters, linked work, public operations, and dashboard controls |
| Index consistency  | Missing revisions, mismatched roots, invalid checksums, excess size, invalid metadata, and deletion conflicts roll back | Upload sessions, file checks, quotas, deletion recovery, and events      |
| Database upgrade   | First nine change hashes stay unchanged; conflicts roll back; retry applies change ten once                             | Container replacement and file plus database backup restoration          |
| Checked guides     | Package scenarios generate the catalog and storage pages after accepted and denied index reads                          | Installed file transfer, browser controls, and complete storage guides   |

The focused index run passed 82 tests with 102 assertions across three files in 12.11 seconds. Its coverage report records all 149 executable lines and 20 functions across the three new product sources. Both new factories also have complete coverage: 327 lines and 33 functions. The command still returned exit code one because other loaded sources lacked complete coverage. This is not a full gate pass.

The affected migration run passed 35 tests with 107 assertions across six files in 20.52 seconds. Two new conflict cases leave the first nine history records and existing catalog records unchanged. Removing each conflict permits a checked retry. Existing interruption cases also passed.

All 20 registered artifact mutations caused assertion failures after passing baselines. Three new mutations remove metadata scope, revision scope, or ready revision checks. The first publication mutation failed outside an assertion. That result was rejected. The test now asserts the complete expected result, and the public mutation command passed on the final source. No timeout or runtime error counted as a killed mutation.

The package guide producer passed 36 tests with 302 assertions in 4.35 seconds. It regenerated the catalog and storage README pages. Installed lifecycle checks then exposed a missed migration-count expectation. After that expectation was updated, all ten lifecycle tests passed with 84 assertions in 18 seconds. These client checks use local fixtures. They do not establish live provider use or installed self-development.

At this checkpoint, type checking and lint passed. Structure, complexity, flat tests, schema ownership, unused code, package boundaries, bounded promises, and asynchronous file checks passed their observed runs. The quality limits remained unchanged. No coverage threshold, exclusion, hook, or failure policy changed.

The branch remains `review/titan-v2` at `bfaf1d89`. Remote `main` remains at `61ad7621`. Repository Actions permissions returned false. No new commit or push was made. The complete strict coverage gate remains unresolved. The current source candidate is not installed, and rolling release acceptance remains open. OpenSpec remains at two accepted tasks out of 274. The full delivery goal remains active.

## Complete local run after the index changes

The complete local run passed 2,232 tests across 151 files. It checked ten snapshots and made 5,060 assertions in 862.71 seconds. Product coverage checked all 191 sources and found zero gaps. The new artifact index sources and both new factories also had no uncovered lines or functions.

The command still failed. Bun's strict coverage threshold also checks loaded test helpers, tooling, and generated plugin files. The retained report lists 129 findings across 84 files outside product sources. Some browser helpers execute through another process and remain uncovered in the parent report. This result is not a full gate pass. No coverage rule was changed to accept it.

The primary checkout retains the complete log and coverage records under `.titan-delivery/artifact-index-full-gate.log` and `coverage/lcov.info`. This avoids the earlier loss of coverage records when a temporary hook snapshot was removed. The run did not create a commit or push. The source and index stayed fixed during the run. OpenSpec acceptance remains unchanged.

## Root registration and mount checks

Root registration now checks current owner rights, user or project scope, and every saved local root before saving a record. A database lock serializes approvals across connections and workspaces. Repeating a request checks its saved digest and directory identity again. Changing ownership with the same request key fails. Public records omit private folder paths.

The local checker compares exact directory identities and backing folders from Linux mount records. A bind mount exposes the same folder at another path. Comparing displayed paths alone can miss that overlap. The [Linux process filesystem guide](https://www.kernel.org/doc/html/next/filesystems/proc.html) describes descriptor mount identifiers and mount table fields. Checks bound table bytes, line bytes, record counts, and descriptor reads. Tests use private user and mount namespaces. They do not change host mounts.

The new mount check replaces the older parent walk. Existing same-folder, nested-folder, reverse, moved-path, and separate-folder tests remain. New cases check actual bind mounts in both directions. Three obsolete parent-walk mutations were removed with the deleted implementation. The replacement guard has its own mutation against the namespace journey.

Mutation tests previously launched an unchanged repository fixture from a compiled test bundle. That could hide a changed child implementation. The command now bundles a declared child fixture with the same changed source. It checks the unchanged bundle first. Assertion failures alone count as killed mutations. A timeout or runtime error still fails scoring.

The first guide run exposed a migration error. The local test database already held change ten, but registration had changed that SQL. Registration now uses change eleven. Change ten stays unchanged. All first nine saved hashes also match the earlier inventory. Upgrade tests start from change ten and check retained records and history. Table and view conflicts roll back change eleven. Removing the conflict permits a checked retry. No database reset was used.

### Verification results

These runs overlap. Their counts must not be added as distinct coverage.

| Check                                     | Observed result                                                         | Boundary                                                    |
| ----------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------- |
| Initial focused storage and catalog run   | 277 tests passed; 479 assertions; 18.70 seconds                         | Local files and real PostgreSQL                             |
| Append-only migrations and package guides | 114 tests passed; 490 assertions; 31.58 seconds                         | Includes the nested-root approval race                      |
| All mutation command groups               | 18 tests passed; 97 assertions; 244.10 seconds                          | Each group checks its registered mutations and baselines    |
| Final migration, mount, and README cases  | 35 tests passed; 42 assertions; 1.64 seconds                            | Includes two migration conflicts and oversized README reads |
| Focused coverage run                      | 230 tests passed; 412 assertions; 8.49 seconds; command failed coverage | Other loaded sources remain incompletely covered            |
| Installed lifecycle and package guides    | 54 tests passed; 418 assertions; 23.36 seconds                          | Local client fixtures; no live provider inference           |
| Final artifact mutation command           | All 24 registered mutations killed; command passed                      | Includes the compiled namespace fixture                     |

The selected registration and mount product files cover all 271 executable lines and 25 functions. The README policy helper covers all 26 lines and two functions. Its shared factory covers all 24 lines and three functions. These scoped results do not replace the complete coverage gate. Child fixture functions and other loaded helpers still have uncovered code. No threshold, exclusion, or failure policy changed.

Type checking, lint, structure, quality, package boundaries, schema ownership, flat tests, promise checks, asynchronous filesystem checks, unused-code checks, and source-comment checks passed. Quality checked 584 files and 3,668 functions. The largest function had 46 statements and 20 decision points. Limits remain 50 and 20. Spelling checked 991 files with zero issues. README checks covered 12 packages with zero failures. License checks passed after updating the lockfile hash. Documentation and OpenSpec checks are recorded after this report is checked.

The catalog and storage guide producer now requires successful and denied registration cases and separate and overlapping bind mounts. It generates both package pages only after those checks pass. The service journey still does not transfer artifact bytes through HTTP, MCP, or the SDK.

### Delivery state

No task checkbox changed. OpenSpec still records two accepted tasks out of 274. Task 32.1 remains open because container replacement and installed artifact journeys are incomplete. Root controls, startup checks, upload sessions, quotas, recovery, remote storage, API, MCP, SDK, dashboard controls, and complete guides remain required. This batch does not establish production readiness or installed self-development.

The work is local on `review/titan-v2`. No new commit or push exists. Local HEAD and remote review remain `bfaf1d89`; remote main remains `61ad7621`. The complete gate still fails coverage outside product sources. Repository rules keep unfinished work off main and require intact hooks. GitHub Actions was checked and remains disabled. No Actions run, paid inference, Titan assignment, or installed-service replacement was performed.

Logs remain under `.titan-delivery`: `artifact-root-registration-mutations.log`, `artifact-root-guides-migrations.log`, `artifact-root-all-mutation-groups.log`, `artifact-root-final-focused.log`, `artifact-root-coverage.log`, `artifact-root-installed-guides.log`, and `artifact-root-final-mutations.log`. Scoped coverage remains in `artifact-root-coverage/lcov.info`. The earlier complete-run diagnosis remains in `artifact-index-full-gate.log` and `coverage/lcov.info`.

Final document checks passed: four edited inputs and reports had zero plain-language findings. Strict OpenSpec validation, document formatting, and README checks passed. Spelling checked 991 files with zero issues. All 18 spelling-policy cases passed with 32 assertions in 130 milliseconds. Index and working-tree whitespace checks passed. No full coverage pass, commit, or push is claimed.

### Package boundary coverage repair

Direct package-graph tests now check public imports, type imports, command entries, and declared dependency edges. Negative cases cover duplicate names, absent workspaces, private exports, relative escapes, undeclared imports, wrong package identities, missing entry files, empty contracts, and cycles. These checks exercise the rule implementation in the test process. They complement the existing command checks.

All 40 boundary cases passed with 40 assertions in the focused coverage run. The graph checker covers all 149 lines and 15 functions. The dependency-direction helper covers all 54 lines and 13 functions. Their shared factory covers all 115 lines and four functions. The command still fails its global coverage threshold because other loaded sources are incomplete. No whole-gate pass is claimed.

The manifest data type now comes from its existing Zod schema in `@titan/types`. Test factories use that owned type. Type checking, lint, quality, schema ownership, and flat-test checks passed. Quality now checks 3,675 functions across 584 files. Statement and decision limits remain unchanged. This repair changes no accepted OpenSpec task or Git revision.

## Artifact service and installed client delivery

Root registration and metadata reads now use the running service registry. The same six operations have HTTP, MCP, SDK, discovery, and OpenAPI contracts. Registration calls the trusted local folder checker. Storage errors become typed invalid-input replies. Other catalog errors keep their existing codes. Public results omit folder paths and object keys.

The Artifacts dashboard registers a folder in the current user or project space. It lists roots, searches metadata, reads root facts, and selects revision facts. The form derives ownership and project scope from the current identity and selection. Extra and repeated form fields fail. Wide and narrow browser cases check approval, refused approval, metadata, revision selection, and layout. The page states that file transfers, previews, and deletion are unavailable.

These are metadata journeys. The tests seed file records directly after checking actual root registration. They do not prove that the matching file exists. They do not upload, download, or complete an artifact transfer. Task 32.6 and task 32.7 remain open.

### Failures found and repaired

Adding operations exposed an old assumption that discovery fit on one page. The About page now reads bounded pages through the complete registered list. Contract tests request an explicit page size. Browser checks require operations near the end of the registry. The default discovery limit remains unchanged.

The first installed SDK run failed because the fixture seeded an unavailable root before testing registration. The checker correctly refused that root. The fixture now registers and repeats the real folder request first. It seeds metadata only before the separate read checks. No product folder check was removed.

Test cleanup now removes artifact approval receipts, revisions, metadata, and roots in dependency order. The cleanup journey seeds those records and keeps a separate workspace's artifact and receipt. Normal, repeated, replaced-server, closed-connection, and injected shutdown failures keep that workspace intact.

Direct inventory cases also check source roots, Unicode and empty files, excluded folders, duplicate workspace patterns, malformed manifests, and read budgets. They exercise the inventory implementation in the test process.

### Verified evidence

These runs overlap. Their counts must not be added as distinct coverage.

| Check                                      | Observed result                                       | Boundary                                                                  |
| ------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------- |
| Initial public service and discovery cases | 66 passed; 135 assertions; 15.14 seconds              | The coverage command failed its global threshold                          |
| Installed SDK and service guide cases      | 162 passed; 538 assertions; 40.42 seconds             | Packed SDK installed from an isolated npm fixture; Bun and Node consumers |
| First browser and cleanup cases            | 19 passed; 31 assertions; 23.06 seconds               | Real Chromium, local files, and PostgreSQL                                |
| Combined public client and dashboard run   | 229 passed; 703 assertions; 95.44 seconds             | Eight files; the coverage command still exited one                        |
| Artifact mutations                         | All 26 killed after passing baselines; command passed | Assertion failures alone counted; includes two new service mutations      |
| Quality guide producer                     | Four passed; four assertions; 1.409 seconds           | Regenerated one stale guide through its registered producer               |
| Documentation package                      | 45 guides; 5,615,546 bytes; passed                    | Full release approval remains separate                                    |

The new artifact handlers, contracts, dashboard code, and rendering helpers cover all 223 executable lines and 18 functions. The dashboard factory covers all 97 lines and eight functions. The three inventory helpers cover all 64 lines and eight functions. The inventory factory covers all 78 lines and five functions. These scoped results do not replace the complete gate. Other loaded files still lack complete coverage. The complete run from the earlier candidate does not qualify this changed source.

The package guide producer requires eight service checks and six browser checks before generating its twelve README pages. The installed SDK guide requires four accepted and four refused artifact journeys. Installed declarations check artifact operation inputs and outputs without repository or Bun types. The complete documentation package initially failed on a stale quality guide. Running its registered producer repaired the receipt. No receipt was edited by hand.

### Task and Git visibility

| Area        | Implemented and checked in this batch                                                    | Acceptance still required                                                               |
| ----------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Task 32.1   | Public registration and scoped metadata access; cleanup isolation                        | Container replacement with retained actual files; startup and configuration checks      |
| Task 32.6   | Six registry operations through HTTP, MCP, source SDK, and installed SDK                 | Metadata edits, deletion, transfers, complete search, skills, and ingestion links       |
| Task 32.7   | Root approval, lists, search, root facts, and revision facts in wide and narrow browsers | Transfers, previews, deletion, artifact events, and storage changes without restart     |
| Task 32.8   | Generated package pages and installed SDK guide from passing cases                       | Complete transfer guides, checked examples, screenshots, telemetry, and provider limits |
| Complete v2 | No scope removed; no additional task accepted                                            | All remaining OpenSpec requirements and complete qualification                          |

OpenSpec remains at two accepted tasks out of 274. No checkbox changed. Live providers, installed self-development, rolling release, and production readiness are not established. No Titan assignment, subagent, paid inference, or installed-service replacement was performed.

The branch remains `review/titan-v2` at `bfaf1d89`. The remote review branch matches that revision. Remote main remains `61ad7621`. Those remote values were read again during this batch. Repository Actions permissions returned false. No new commit or push exists. Existing coverage thresholds, exclusions, hook checks, and failure policy remain intact.

The full coverage failure prevents a verified commit. Repository rules require unfinished work to stay on the review branch until required gates pass. This is a gate failure, not a Git permission failure. Local source, staged work, accepted tasks, committed revisions, remote review, and remote main remain separate states.

Retained logs are `.titan-delivery/artifact-installed-guides.log`, `artifact-dashboard.log`, `artifact-public-coverage.log`, `artifact-public-mutations.log`, and `artifact-quality-guide.log`. Scoped coverage is in `.titan-delivery/artifact-public-coverage/lcov.info`. The earlier complete-run diagnosis remains in `artifact-index-full-gate.log` and `coverage/lcov.info`.

Continue the full delivery goal. Repair strict coverage without weakening it. Finish artifact transfers, recovery, configuration, file persistence, and their complete client journeys. Continue every other open v2 requirement. Run the required candidate checks before committing and pushing. Do not treat this metadata batch as complete artifact delivery.

Final static checks passed on this batch. Lint checked 635 files. Quality checked 598 files and 3,772 functions. Its largest function had 46 statements and 20 decision points. Type, structure, flat tests, schema ownership, unused code, package boundaries, bounded promises, asynchronous files, source comments, QA inventory, licenses, and document formatting passed. README checks found zero failures across twelve packages. Six edited inputs and reports had zero plain-language findings. Document checks found zero findings across 106 files. Spelling checked 1,006 files with zero issues. Strict OpenSpec validation and both whitespace checks passed. These checks do not replace the failed coverage gate or establish a commit or push.

## Verification repair and current delivery visibility

The OpenSpec checker now has direct cases for broken ownership maps, repeated entries, absent references, invalid acceptance states, and false task closure. Cases also check the archived command inventory. The three checker modules cover all 180 executable lines and 22 functions in the focused run.

The schema checker now has direct cases for executable contracts, data shapes, imported declarations, shadowed built-in names, invalid source, and declaration limits. One new case first failed. A namespace import named `Promise` was treated as the built-in executable type. The binding check now distinguishes a missing import from an empty namespace member. Cases also check a namespace named `Function`. The schema checker covers all 163 executable lines and 23 functions after the repair.

Browser case tables and guide staging now live apart from browser execution. Parent tests no longer load browser functions merely to read those tables. Browser journeys still run through the same Node process fixture. No journey or assertion was removed. The browser case module covers all 84 executable lines. The guide helper covers all nine lines and its one function.

| Check                                                                                             | Observed result                                       | Boundary                                             |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------- |
| Browser and specification cases                                                                   | 99 passed; zero failed; 330 assertions; 93.41 seconds | Six files; coverage command exited one               |
| Final policy cases                                                                                | 218 passed; zero failed; 232 assertions; 2.21 seconds | Seven files; coverage command exited one             |
| Type, lint, schema, structure, promises, asynchronous files, comments, unused code, and QA checks | Passed                                                | Local checks; complete delivery remains open         |
| Flat-test check                                                                                   | Passed after removing test control flow               | The first check rejected a conditional inside a test |

The policy run also checks the existing package graph, dependency direction, README, and source inventory cases. These scoped results do not replace the full gate. Other loaded files still lack complete coverage. Thresholds, exclusions, hooks, and failure policy remain unchanged. The earlier complete run does not qualify this changed candidate.

### Commit, push, and task state

| State                            | Current value                       |
| -------------------------------- | ----------------------------------- |
| Working branch                   | `review/titan-v2`                   |
| Local commit                     | `bfaf1d89`                          |
| Remote review commit             | `bfaf1d89`                          |
| Remote main commit               | `61ad7621`                          |
| New commit or push in this batch | None                                |
| Accepted OpenSpec tasks          | Two of 274; no checkbox changed     |
| Complete current-candidate gate  | Not passed                          |
| GitHub Actions                   | Disabled; permissions checked again |

The remote values were read during this batch. Code changes remain local until the required gate passes. Repository rules keep unfinished work on the review branch. Installed self-development, rolling release, and full v2 acceptance remain open. No Titan assignment, subagent, paid inference, or installed-service replacement occurred.

Retained evidence is `.titan-delivery/browser-boundaries-coverage.log` and `.titan-delivery/schema-policy-coverage.log`. Their sibling coverage folders hold the LCOV reports. Continue the complete product delivery and remaining verification repairs. Do not count this repair as completed product acceptance or a pushed increment.

Final checks passed: lint checked 641 files. Quality checked 604 files and 3,791 functions, with maxima of 46 statements and 20 decisions. Type, unused code, package boundaries, schema ownership, flat tests, structure, promises, asynchronous files, comments, and QA checks passed. The report had zero plain-language findings. Strict OpenSpec validation passed. Scenario checks found zero errors and still reported 538 pending acceptance scenarios. Document checks found zero findings across 106 files. Document formatting passed. The quality guide producer passed four tests and four assertions in 1.63 seconds. The documentation package check passed for 45 guides and 5,614,370 bytes. Both whitespace checks passed. None of these checks establishes a complete coverage pass, commit, or push.
