# Development rules

The first runtime was rejected. This is the required repair contract, not a claim that the current tree satisfies it. The reference is the sibling scratch-pad repository.

V2 plans each demand as bounded persona turns with structured requests, independent falsification, and correction rounds. Titan arbitrates current evidence against agreed gates. Acceptance, publication authority, and deployed verification remain separate. Changed candidates require fresh affected checks.

Independent local and hosted Titans can join organization networks, contribute work, and exchange permitted graph records. Designated hosted coordinators govern admitted shared scope through explicit delegation and authority terms. Federation links require checked service identities even when loopback use has no login. Private work stays local, copied evidence retains its lineage, and partitions cannot create competing shared authority. Replicated succession requires a checked quorum protocol and PostgreSQL write fencing. Network operations, recovery, dashboard controls, telemetry, formal checks, and generated guides remain mandatory.

V2 extensions use stable versioned contracts, isolated workers, and independent updates. Private third-party extensions pass scoped conformance and affected dependency checks without repeating whole-product qualification. Changed core and shared contracts retain their applicable gates. Bundled adapters follow repository rules; private extension authors need not adopt internal Titan implementation rules.

V2 adopts the complete scratch-pad end-to-end delivery flow under Docker and PostgreSQL. All shipped or published documentation is generated from passing scenarios and checked source inputs. Failed scenarios or document checks block publication. OpenSpec artifacts and scenario narratives remain authored inputs. The earlier separation between documentation and end-to-end generation applies only to the retained legacy runtime.

All project documentation uses ISO 24495-1:2023 plain language and ASD-STE100 Simplified Technical English. This includes OpenSpec, authoring inputs, generated output, and MCP skill and workflow instructions. Pin the writing rules and approved technical terms. Check both source text and rendered output; retain reader review. Missing required checks block promotion. A partial checker cannot establish complete standards compliance.

Skills are capabilities of the same MCP service. The operation registry supplies MCP tools, skill guidance, HTTP contracts, and checked documentation. Normal discovery, retrieval, and authoring require no separate skill service or file installation.

V2 owns the complete specification, priority, backlog, delivery, and operations lifecycle through its MCP. Channels, per-problem blackboards, people, and distributed harness teams use that same service. OpenSpec is used to record this repository change; it is not a required Titan runtime dependency.

Every scratch-pad capability and layer and every Titan engineering practice remains mandatory. Compare TypeScript, Python, Go, and Rust against that complete scope before backend selection. Preserve the monorepo and map each existing ownership, type, boundary, hook, coverage, and coding rule to the selected language. Existing TypeScript-specific rules below still bind the legacy tree.

Isolated local authentication is optional. Distributed access requires Dex or a checked JWT layer and encrypted ingress. Async work, streams, SSE, durable recovery, and measured scaling are required. The dashboard includes authorized human collaboration controls. The generated SDK requires private local npm installation and end-to-end acceptance; external publication remains separately authorized. No partial slice establishes complete delivery.

Every Titan capability, operation, setting, and configuration field needs a discoverable working dashboard control and browser acceptance. Cover immediate, secret, restart, environment, and deployment settings with guided edits, current grants, desired and effective values, validation, history, and recovery. Missing control mappings fail delivery.

Multiplayer calibration, recalibration, and live steering are required, with explicit directive acknowledgement and safe active-work transitions. KB context and workflow inspection remain prominent. OpenTelemetry traces, metrics, logs, local collection, queryable storage, and scoped dashboard inspection cover the complete lifecycle.

Titan checks rolling releases automatically. Installation is manual from the dashboard or automatic under an explicitly enabled policy. Verify release artifacts, compatibility, backups, active-work draining, migrations, readiness, and recovery. A restricted deployment controller applies approved plans; ordinary product containers retain their no-socket boundary.

A rule is complete only when a blocking check and a negative fixture prove it. Missing jobs must fail the rule registry check. Do not add broad ignores to make the repair pass.

| Area                 | Required rule                                                                                                                                                                             | Blocking job                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Ownership            | Constants and enums in constants; Zod data schemas and contracts in types; text in messages; configuration and environment access in config                                               | Biome plugins, schemas, configuration   |
| Types                | Strict types; no local interfaces, aliases, object types or string-literal types outside the reference rules                                                                              | Biome plugins, typecheck                |
| Structure            | At most two nesting levels; no comments; asynchronous I/O in product, tooling and tests; buffers for file data and streams where they avoid whole-input accumulation; lazy initialization | structure, source-comments, async, lazy |
| State                | Bounded shared stores and bounded parallel work; no direct Promise.all or Promise.allSettled; use lazy capped utilities; no unbounded module or class collections                         | structure, stores, concurrency          |
| Packages             | Explicit public exports, declared dependencies, acyclic graph, no deep imports, vendor isolation, no product-to-test imports                                                              | boundaries                              |
| Repository           | Private manifests, package READMEs, pinned tools and lockfile, no unused source or dependencies                                                                                           | repo, readmes, knip                     |
| Formatting           | Biome for code and JSON; dprint for Markdown, TOML, YAML and Containerfiles                                                                                                               | biome, dprint                           |
| Text                 | Spelling, plain language, links and parseable diagrams                                                                                                                                    | cspell, plain-language, links, mermaid  |
| Secrets              | Scan the index at commit and every outgoing change at push; never print a secret                                                                                                          | secret-scan, secretlint                 |
| Tests                | Named tiers, shared factories, flat case tables, at least two positive and two negative `.each` cases per subject; shared test and general utilities, isolated process tests              | testing, unit-cases, tiers              |
| Coverage             | Complete product source loaded and fully covered in lines and functions; missing files fail                                                                                               | coverage                                |
| End to end           | Strict versioned vendor stubs, CLI/HTTP/MCP parity, restart and interruption cases, installed-package use                                                                                 | e2e, contracts, package                 |
| Documents            | Technical architecture, development and testing guides, current commands, checked workflows and links                                                                                     | docs, docs-scope, concrete-docs         |
| Skills and knowledge | One canonical source, current commands and guides, reproducible evidence and no secret records                                                                                            | skills, skills-fresh, agent-knowledge   |
| OpenSpec             | Valid applicable changes, complete ownership maps, no false completed tasks                                                                                                               | openspec, scenarios                     |
| Hooks                | Pinned tools; staged checks at commit; conventional messages; complete outgoing-revision verification at push                                                                             | hook-fixtures, commitlint, verify       |
| Timing               | Named host and versions; complete check timings; cold and warm E2E measurements; no omitted work                                                                                          | performance                             |

Lefthook now runs exported staged-content checks, scans commit messages before Conventional Commits validation, and checks outgoing revision snapshots. Install with `bun run hooks:install`; see [the development guide](docs/development.md). The initial jobs do not yet enforce every rule in this table, and passing these jobs does not establish complete reference parity. Hook-policy and snapshot fixtures prove the implemented subset; they do not close the remaining parity work.

Product-specific reference rules such as OpenAPI/SDK parity apply when Titan exposes the corresponding capability. Their Titan equivalents must be recorded and checked; an absent feature remains an acceptance gap.

Package direction includes runtime and development manifests. Core uses only shared foundations; adapters use core, foundations and their own registered vendor SDKs. Runtime composes adapters. Product packages cannot acquire test dependencies. Test support flows downward from aggregation through factories to framework. Required package policy binds names to directories and checks every workspace. Test registrations live only in testing/unit, testing/integration or testing/e2e; contract cases use one of those tiers. Keep test-only support under testing. The flat-test gate rejects misplaced registrations and product or tooling support directories.

GitHub Actions requires explicit user authorization. Keep repository Actions disabled and verify that setting before each push. The local hook-policy gate rejects injected workflow files. General commit and push authorization does not authorize Actions.

Public offline example answer documents live under tests/*.answers.yaml to preserve the specified first-use commands. They ship with the examples. Test registrations, case tables, factories and support remain under testing.
