# Docker, authoring, and formal verification revision

This document records the earlier platform decision. The complete calibrated scope remains binding. The [comparison fixtures](comparison/README.md) record later executable checks and their limits. TypeScript, Python, Go, and Rust remain under assessment. No backend has won.

## Binding product decisions

The user rejected SQLite and reported that the existing installation was painful on Mac and Windows. V2 therefore uses Docker Compose and PostgreSQL everywhere, including local owner installations. This changes the previous proposal's storage choice. There is no SQLite fallback, cache, lock service, or coordination database in v2. Legacy files remain intact for explicit import. Import tooling does not become a dependency of the v2 service.

MCP includes skill and workflow authoring, not only discovery or execution. The required lifecycle includes drafts, revision-aware edits, validation, dry-run, publication, retirement, import, export, and retained evidence. The API and MCP invoke the same operations and permissions.

The deployment matrix contains local owner, local team, hosted owner, and hosted team modes. The application and PostgreSQL images stay the same. Configuration changes identities, membership, ingress, capacity, and storage settings. Moving to team mode does not publish private owner data.

Reader: a developer building or reviewing v2. Purpose: identify the changed contracts, required evidence, and limits of each verification layer.

## What formal verification covers

| Layer                    | Planned method                                                                           | Required claims                                                                                    | Boundary                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Coordination             | TLA+ specifications checked with TLC                                                     | Task ownership, stale-result refusal, revocation, cancellation, publication, and budget invariants | Finite configurations and stated progress assumptions                              |
| Selected executable code | Dafny translation checked in four native research clients                                | Grant intersection, lease-result acceptance, exact budget arithmetic, and termination              | Compiler, generated runtime, wrappers, and database effects need separate evidence |
| Real service transitions | PostgreSQL concurrency tests and model trace checks                                      | Committed operations follow permitted transitions under faults and races                           | Executed cases do not prove every possible deployment                              |
| MCP and API              | Shared schemas, authority checks, protocol contracts, and scoped verification operations | Equivalent operations, rejection behavior, report authenticity, and evidence freshness             | Protocol compatibility depends on actual tested clients                            |
| Ingestion                | Bounded source-grounded solver checks and calibrated language evidence                   | Formal implication within a declared encoding and traceable empirical evidence                     | Correct source interpretation still needs independent evidence                     |
| Release                  | Containerized checks and build-bound report manifests                                    | Required results match the released source and images                                              | Real host results remain necessary for platform claims                             |

Dafny has now verified four pure decision functions and translated them for all four candidates. Each native research client passed the shared execution cases. These checks cover Linux on AMD64. They do not prove service enforcement, wrappers, database effects, or the second container architecture. The user has since selected TypeScript for the whole owned stack. The checked JavaScript proof output feeds that implementation; both container architectures remain required qualification.

The proof manifest names assumptions and trusted boundaries. A finite model pass is never described as proof of the whole codebase. Negative model variants and rejected proof bypasses are required so the gate proves it can detect errors. Report signatures or equivalent trusted runner receipts prevent authored content from declaring itself verified.

## Docker delivery and portability

Docker Compose is the required orchestrator for installation, dependency startup, migrations, service readiness, executor operation, and verification tools. The planned image targets are `linux/amd64` and `linux/arm64`. These are product targets, not observed successful builds. The runtime does not require host Bun, Python, PostgreSQL, or formal tools. Docker images and proof dependencies are pinned and prepared before offline verification.

Database and artifact data use explicit local folders mounted into their assigned containers. Each installation retains its user home and registered project spaces. User and project knowledge stay separate in database records and file roots. Repository bind mounts belong only to scoped executors. Default containers do not receive privileged mode or the host Docker socket. The default MCP connection uses Streamable HTTP. A containerized standard-input bridge covers clients that require a subprocess connection. Protocol bytes and diagnostic logs use separate streams.

Mac acceptance must run on declared actual Mac hardware, including the claimed architecture. Windows acceptance must run on the declared Windows and Docker Desktop versions with the WSL 2 backend. Linux acceptance must run on declared Linux hosts. Emulation alone cannot establish host behavior. Acceptance includes clean installation, authoring, repository mounts, paths, permissions, networking, MCP connections, campaign recovery, upgrade, backup, and restore. Reports record source and image digests, host identity, tool versions, commands, results, and remaining gaps.

Initial startup dependencies are not enough. Tests must restart PostgreSQL after the application has admitted work. A failed migration or lost database makes the service unready; it never creates an embedded fallback database. Stop preserves the configured local state folders. Destructive reset remains a separate authorized operation.

## Primary research

These official pages were opened during the revision. The following summaries are paraphrases.

- [Docker multi-platform builds](https://docs.docker.com/build/building/multi-platform/) describes images for multiple architectures and build strategies. This informs image delivery; it does not replace host acceptance.
- [Compose startup ordering](https://docs.docker.com/compose/how-tos/startup-order/) describes health-dependent startup. Titan also needs application recovery after dependencies restart later.
- [Docker Desktop and WSL](https://docs.docker.com/desktop/features/wsl/) describes the Windows backend and host integration. Titan's mount and client-pipe behavior remains an acceptance obligation on actual Windows hosts.
- [TLA+ tools](https://lamport.org/tla/tools.html) describes TLC checking safety and progress properties. Titan will retain model configurations and bounds so readers can judge the scope of each result.
- [Dafny reference](https://dafny.org/latest/DafnyRef/DafnyRef) describes verification and a JavaScript compilation target. It also describes options that skip verification; Titan's gate must reject those options.

The references justify evaluating these tools. They do not prove this repository already implements the proposed architecture.

## Evidence from the initial planning revision

The inspection host reported Linux on `x86_64`. The Docker client reported version `29.9.2`; Compose reported `v5.6.1`. The connected server identified itself as Podman Engine `4.9.3`. This is not actual Docker Engine or Docker Desktop acceptance evidence. No v2 Compose stack, formal service model, or verified decision module has been implemented in this proposal revision. No Docker startup, container image build, TLC check, Dafny proof, Mac run, or Windows run is claimed here. The existing Z3 counterexamples remain ingestion research evidence; they do not establish service verification.

All implementation tasks were pending in that revision. The revised acceptance map preserves original scenario ownership and adds the new required scenarios. Current delivery requires the complete integrated scope. The comparison fixtures provide component evidence and do not establish full product fitness.

## Earlier platform revision verification record

- Strict OpenSpec validation passed; all four required artifacts are complete.
- The repository specification checker passed with zero errors for every change it discovered. This change has 11 capabilities, 52 requirements, 105 scenarios, and 73 pending implementation tasks.
- Plain-language checking reported 67 main files and zero findings. Separate checking of both research documents reported two files and zero findings.
- Scoped spelling checked 17 files and reported zero issues. Repository links and heading targets passed.
- All 35 original requirement names and 71 original scenario names remain present. Every original task was retained and remapped into the revised order.
- The Git index and unrelated tracked edits match the captured pre-revision fingerprints. Whitespace review of all 19 change files reported zero findings.
- Document formatting was applied and checked with the pinned formatter.
- Runtime verification remains pending: no v2 container build, database acceptance, formal service proof, Mac acceptance, or Windows acceptance ran in this revision.

The global OpenSpec context now records PostgreSQL, Docker orchestration, MCP authoring, formal checks, and actual host acceptance as v2 requirements. The previous SQLite requirement remains only as legacy history. Production deployment, commit, and push remain outside this proposal revision.

The later [documentation and dashboard revision](documentation-and-dashboard.md) extends this contract and records the current requirement and scenario counts. The counts above describe the earlier platform revision.
