# Complete v2 calibration contract

## Purpose and status

Reader: a developer or owner checking the full agreed product scope. Purpose: locate every calibrated requirement, its acceptance cases, and remaining delivery work in this single OpenSpec change.

The active change remains `pivot-to-shared-swarm-service-v2`. No second change was created. This revision captures the complete agreed outcome, not a reduced implementation slice. Earlier reports describe earlier decisions. The current contract uses TypeScript for the whole owned stack. It replaces the four-language selection, mandatory isolated-local authentication, and read-only-only dashboard assumptions.

## Required product and delivery scope

| Required outcome                                                                | Owning specs                                                      | Required evidence                                                                                              |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| One MCP with the entire lifecycle, including KB                                 | shared-operation-service; versioned-swarm-catalog                 | Fresh-client discovery, complete operation coverage, and interface parity                                      |
| Native specifications, designs, acceptance, priorities, and backlog             | native-spec-delivery                                              | Author, review, approve, prioritize, decompose, and trace changes without an external planner                  |
| Continuous delivery and operations                                              | native-spec-delivery                                              | Immutable candidates, release authorization, health, incidents, recovery, and linked backlog work              |
| Channels and per-problem blackboards                                            | multiplayer-problem-spaces                                        | Membership, threads, attachments, replay, revision conflicts, evidence, and disputes                           |
| People and local or distributed harness swarms                                  | multiplayer-problem-spaces; swarm-executor-delivery               | Attributed participation, matching capability grants, reassignment, and retained uncertainty                   |
| Alignment, calibration, and work assurance                                      | aligned-swarm-campaigns; swarm-calibration; verified-service-core | Pinned agreements, held-out results, independent challenges, executable decisions, and model traces            |
| Complete persona, skill, and workflow lifecycle                                 | versioned-swarm-catalog; mcp-skill-workflow-authoring             | Authoring, evaluation, revision pinning, publication, assignment, retirement, and history                      |
| Required async streams and SSE                                                  | async-swarm-scaling; durable-swarm-messaging                      | Incremental ingress results, replay across replicas, backpressure, fairness, and revocation                    |
| Docker and PostgreSQL on actual target hosts                                    | docker-swarm-deployment                                           | Real install, networking, mounts, restart, backup, restore, and upgrade results; no SQLite                     |
| Optional isolated local authentication and mandatory distributed authentication | scoped-swarm-cooperation                                          | Local use without login; Dex or checked JWT configuration for distributed use                                  |
| Source evidence, provenance, corroboration, and research minimum                | source-grounded-ingestion                                         | Independent evidence lineage, conflict, exact mutations, calibrated NLI, quarantine, and invalidation          |
| Mandatory dashboard and human controls                                          | swarm-dashboard-experience                                        | Blog-derived design, improved components, complete lifecycle controls, accessibility, and actual browser tests |
| Full scratch-pad and Titan practices                                            | full-reference-delivery                                           | Every reference capability, layer, monorepo rule, coding standard, and gate mapped without exclusions          |
| Complete SDK and private local npm pipeline                                     | private-sdk-delivery                                              | Packed artifact, private registry installation, clean consumer, streams, parity, and integrity                 |
| Generated documentation in the required language                                | scenario-generated-documentation                                  | Passing scenarios, complete producer coverage, ISO and STE rule review, and site acceptance                    |
| Whole-stack TypeScript and full qualification                                   | runtime-language-assessment                                       | Complete ownership checks, internal work measurements, proof integration, risks, and delivery evidence         |
| Whole-product fitness and deliverability                                        | full-reference-delivery                                           | Integrated intended-use journeys, failures, recovery, evidence limits, and explicit release blockers           |

Every scenario maps to one pending implementation task in [the acceptance map](acceptance-map.tsv). All capabilities remain part of one complete delivery even when implementation uses ordered stages. The report and matrix must cover each reference item individually; this summary table is not that completed audit.

## Native lifecycle and self-sufficiency

OpenSpec records this repository change. It is not a runtime dependency of the product. Titan owns the authoritative specification, design, priority, backlog, workflow, task, release, and incident records. External planning tools and sibling repositories are unnecessary for normal operation. Optional imports and exports preserve revision and evidence links without creating a competing source of truth. Docker, PostgreSQL, configured execution harnesses, and selected verification tools remain explicit dependencies.

The native lifecycle is problem, specification, alignment, prioritized backlog, bounded plan, implementation, challenge, revision, acceptance, delivery, and operations. Operational failures feed back into owned and prioritized backlog work. Changed requirements invalidate affected evidence. Changing priority cannot silently abandon active attempts or bypass authority. Self-management uses those same controls; it does not authorize unlimited external publication or deployment.

## Assessment and compliance boundaries

The user selected TypeScript for the whole application and delivery stack to reduce moving parts. This includes ingestion, orchestration, internal asynchronous work, dashboard, CLI, SDK, plugins, tests, document generation, and release tooling. Historical comparison prototypes remain research only. Each installation has one Titan server and one PostgreSQL database, with no separate worker service. Qualification covers every reference layer and all internal work costs. The language decision does not establish passing product acceptance.

The supplied ingestion research defines minimum capabilities, not permission to adopt incorrect acceptance logic. Retain its AST, numeric, modal, quantifier, async, solver, and language-evidence depth while correcting source omissions and vacuous verification. Copies of one source do not become independent corroboration. Statistical contradiction does not become a formal proof. Unsupported required operators remain visible qualification gaps until implemented and tested.

No GitHub Actions, paid inference, external publication, or production access is authorized by this specification update. A private registry acceptance run is distinct from an authorized external npm release. The SDK registry product, external package visibility, capacity objectives, target host versions, and winning backend remain decisions to complete.

## Delivery state

The initial revision changed only planning artifacts and documentation rules. No runtime code, deployment stack, database, container, or service was changed or restarted. The full TypeScript implementation, native lifecycle, streaming service, SDK pipeline, and integrated qualification remain delivery work. Specification validation cannot establish product readiness, full standards compliance, or actual host performance.

## Revision verification record

- Strict OpenSpec validation passed. All four planning artifacts are complete.
- The repository specification checker reported 75 files and zero plain-language findings, with zero specification errors across discovered changes.
- The change now contains 19 capabilities, 102 requirements, 205 scenarios, and 125 pending implementation tasks.
- All 69 earlier requirement names and 139 earlier scenario names remain present.
- Every scenario has one matching pending acceptance-map row and a valid implementation task owner.
- Separate plain-language checks of this report and the development rules reported two files and zero findings.
- Repository documentation checks reported 93 files and zero findings. Links and heading targets passed.
- Scoped spelling reported 30 files and zero issues. Pinned document formatting passed.
- The Git index and unrelated tracked edits match the captured pre-revision fingerprints.
- Tracked diff checking and whitespace review of all 31 change files found no whitespace errors.

These are planning and document results. No backend winner, completed reference audit, runtime implementation, or end-to-end product result is claimed. No runtime code, Compose stack, running container, database, or service configuration was changed or restarted. No commit, push, deployment, GitHub Actions run, or paid inference occurred.

The later [steering and operations revision](steering-and-operations.md) adds mandatory live steering, OpenTelemetry, every dashboard setting, and rolling updates. Its verification record contains the current counts.
