## 1. Docker and PostgreSQL foundation

- [ ] 1.1 After completing the reference inventory and language decision, record the current commands, journal formats, dirty-work boundaries, and verification baseline; review the inventory before implementation.
- [ ] 1.2 Define pinned application, PostgreSQL, migration, and executor images and Compose services; check readiness, explicit local folder mounts, and internal database networking.
- [ ] 1.3 Define PostgreSQL storage contracts and migrations in Docker; prove interrupted migration recovery without changing legacy storage.
- [ ] 1.4 Inventory and replace SQLite storage, caches, locks, and coordination in the v2 dependency graph; prove a reintroduced dependency fails verification.
- [ ] 1.5 Run storage contracts against real containerized PostgreSQL; prove conflict, duplicate delivery, and restart behavior in local and hosted configurations.
- [ ] 1.6 Define local owner, local team, hosted owner, and hosted team configuration contracts; prove mode changes preserve workspace privacy.
- [ ] 1.7 Add multi-architecture image and containerized MCP bridge definitions; prove protocol output excludes logs and privileged Docker access is absent.
- [ ] 1.8 Implement user-home and project-space storage plans with explicit local PostgreSQL, knowledge, artifact, backup, telemetry, and configuration folders; reject unsafe paths and competing installation ownership.
- [ ] 1.9 Wire approved local folders into dedicated Compose containers and dashboard inspection; prove replacement, missing mounts, permission refusal, relocation, and recovery on every declared host.

## 2. Shared service contracts

- [ ] 2.1 Define operation schemas, errors, request keys, and expected revisions; pass schema and conflicting-request unit cases.
- [ ] 2.2 Implement the registry and shared policy pipeline; pass identical allowed and denied calls through both adapter test fixtures.
- [ ] 2.3 Add HTTP and MCP adapters with the installed SDK; pass protocol negotiation, output equivalence, and unsupported-client cases.
- [ ] 2.4 Add bounded operation-status tools and optional Tasks mapping; prove reconnect works without the extension.
- [ ] 2.5 Generate OpenAPI descriptions and typed client bindings; prove their schemas match the registry and MCP tool contracts.

- [ ] 2.6 Expose every native lifecycle family through the one MCP registry; prove a fresh client needs no external planner.

## 3. Formal verification foundation

- [ ] 3.1 Run the executable-proof compatibility checks under the TypeScript runtime on both container architectures; retain proved output, exact arithmetic checks, and runtime dependencies.
- [ ] 3.2 Define TLA+ coordination models and finite TLC configurations; check ownership, cancellation, revocation, budgets, specification invalidation, backlog readiness, blackboard conflicts, streams, and release authorization.
- [ ] 3.3 Add deliberately broken model variants; prove each affected safety property yields a retained counterexample.
- [ ] 3.4 Implement and prove executable grant intersection, lease-result acceptance, and budget arithmetic; generate or verify the executable modules used by the selected service runtime.
- [ ] 3.5 Bind proof manifests to source, generated code, tool images, properties, and service builds; reject edited output, skipped verification, and forged reports.
- [ ] 3.6 Add exact-value wrappers and transaction trace checks; reject invalid numeric input and compare real database transitions with the model.
- [ ] 3.7 Expose approved verification requests, property discovery, reports, and counterexamples through HTTP and MCP; reject arbitrary commands and foreign proof paths.
- [ ] 3.8 Add containerized proof and release gates; prove missing, stale, timed-out, and incomplete checks block publication and release.

- [ ] 3.9 Model steering, configuration revision guards, upgrade ownership, admission, drain, and recovery; retain counterexamples and compare implementation traces.

## 4. Catalog and MCP authoring

- [ ] 4.1 Implement create, get, list, search, update, and delete for all four catalog kinds; pass complete management and invalid-data cases.
- [ ] 4.2 Retain immutable revisions and referenced history; pass pinned-input, stale-write, and referenced-deletion cases.
- [ ] 4.3 Add skill dependency checks and persona tool requests; prove imported instructions cannot expand executor grants.
- [ ] 4.4 Wire local CLI clients to the registry; complete a catalog round trip through CLI, HTTP, and MCP.
- [ ] 4.5 Add workflow definitions, step contracts, and pinned dependencies to the catalog; prove invalid references and cycles produce field-level errors.
- [ ] 4.6 Expose skill and workflow draft editing, validation, publication, and retirement through MCP; complete an authoring round trip without server-file access.
- [ ] 4.7 Implement dry-run planning; prove it reports required permissions and budget without dispatch, file changes, model calls, or spending reservations.
- [ ] 4.8 Require current validation and formal evidence at publication; prove editing either artifact invalidates the earlier reports.
- [ ] 4.9 Add bounded import and export for skills and workflows; prove credentials stay excluded and retirement blocks new dispatch while retaining history.

- [ ] 4.10 Integrate a scoped skill source into the MCP endpoint; prove a fresh client can discover, read, and author without separate installation.
- [ ] 4.11 Generate operation skill guidance from the registry; reject stale contracts and prove authored instructions cannot change schemas or grants.
- [ ] 4.12 Test native skill extension and ordinary tool parity with pinned SDK clients; prove revoked cached access discloses no protected content.

- [ ] 4.13 Implement complete persona authoring, evaluation, publication, assignment, retirement, and history; reject inherited evaluation after a revision changes.

- [ ] 4.14 Add prominent KB inspection and versioned knowledge attachment to work directives; prove source, trust, and evidence links survive steering.
- [ ] 4.15 Preserve user and project KB scopes through MCP, SDK, CLI, dashboard, and storage; test combined queries, same-name entries, explicit promotion, and foreign-project refusal.

## 5. Identity and controlled sharing

- [ ] 5.1 Add local owner identity, workspace membership, and revocation; pass authorized collaboration and revoked-member cases.
- [ ] 5.2 Apply scoped reads to discovery, search, caches, artifacts, and events; pass foreign-identifier and cursor-isolation cases.
- [ ] 5.3 Add revision-specific sharing and revocation; prove later revisions and private source artifacts remain hidden.
- [ ] 5.4 Add repository-scoped executor grants; prove expiry and revocation reject subsequent service writes.
- [ ] 5.5 Add remote-startup configuration checks; prove missing identity verification or encryption prevents unsafe startup.

- [ ] 5.6 Add isolated local operation without authentication and optional login; reject unauthenticated distributed startup.
- [ ] 5.7 Implement Dex or thin JWT verification with current membership checks; prove wrong issuers, invalid signatures, and revoked grants fail.

## 6. Durable tasks and messages

- [ ] 6.1 Persist task transitions and transactional outgoing messages; pass crash-before-commit and crash-after-commit cases.
- [ ] 6.2 Implement leases, renewal, fencing, and duplicate receipt records; pass duplicate-delivery and stale-result cases.
- [ ] 6.3 Implement conversation sequences, cursor replay, and retention gaps; pass reconnect and expired-cursor cases.
- [ ] 6.4 Add cancellation confirmation and uncertain-effect reconciliation; prove lost acknowledgements cannot cause an automatic unsafe repeat.
- [ ] 6.5 Add payload limits, queue quotas, fair scheduling, and retry exhaustion; prove bounded growth and cross-workspace progress.

## 7. Connected harness slice

- [ ] 7.1 Implement executor registration and outbound task claims; pass connected assignment and absent-executor cases.
- [ ] 7.2 Adapt runner behavior to pinned tasks after replacing SQLite-bound persistence; prove grants, file claims, and checkpoint behavior remain binding.
- [ ] 7.3 Connect Codex and Claude backend interfaces through injected test backends; pass assignment and reconnect cases without live inference.
- [ ] 7.4 Retain candidate commitments and command evidence; prove a changed dependency invalidates earlier review.
- [ ] 7.5 Add executor shutdown and restart reconciliation; prove uncertain attempts remain visible without inventing agent activity.

## 8. Aligned campaign slice

- [ ] 8.1 Persist campaign briefs, revisions, approvals, and dependencies; prove changed acceptance rules require renewed approval.
- [ ] 8.2 Add atomic budget reservations, settlements, deadlines, and retry limits; pass competing-reservation and exhaustion cases.
- [ ] 8.3 Add pause, resume, and stop transitions; prove resume reconciles active attempts before further dispatch.
- [ ] 8.4 Add build and independent challenge stages; retain a reproducible refutation and reject a renamed self-reviewer.
- [ ] 8.5 Add authorized decisions and publication checks; prove missing evidence or conflicting checks block acceptance despite majority approval.

## 9. Source-grounded ingestion slice

- [ ] 9.1 Persist sources, spans, contextual facts, candidates, and stage outcomes; pass duplicate-submission and interrupted-ingestion cases.
- [ ] 9.2 Add source-coverage and original-claim checks; reject the omitted-deadline fixture before mutation scoring.
- [ ] 9.3 Implement the bounded formal grammar and isolated solver process; pass contradictory-base, unsupported-quantifier, timeout, and resource-limit cases.
- [ ] 9.4 Implement syntax-tree serialization and mutation classification; pass round-trip, compatible-weakening, and no-eligible-mutation cases.
- [ ] 9.5 Implement span-aware prose mutations and strict evaluator batches; reject double negation, identifier edits, missing results, and invalid probability values.
- [ ] 9.6 Implement version-checked acceptance, quarantine, conflicts, and source retraction; prove stale policy and retracted sources block trusted retrieval.

- [ ] 9.7 Persist the provenance graph through source, extraction, evidence, decisions, and dependent work; prove upstream invalidation reaches downstream acceptance.
- [ ] 9.8 Implement independent corroboration and contextual conflict reports; prove copied sources cannot inflate independent evidence.

- [ ] 9.9 Map the supplied ingestion research operators to bounded implementations and counterexamples; prove safe quantified AST mutation and exact numeric prose edits before complete qualification.

## 10. Calibration and gate release

- [ ] 10.1 Define versioned evaluation datasets and exposure records; detect contaminated held-out cases.
- [ ] 10.2 Implement false-acceptance, false-rejection, abstention, coverage, and uncertainty reports; verify calculations against labeled fixtures.
- [ ] 10.3 Add predeclared domain policies and advisory defaults; prove unmeasured thresholds cannot enable automatic acceptance.
- [ ] 10.4 Add evaluator-version invalidation and label adjudication; prove model changes and corrected labels require reassessment.
- [ ] 10.5 Select the first claim domain and obtain an authorized held-out evaluation; activate no automatic gate without its passing report.

- [ ] 10.6 Add user-requested and drift-triggered recalibration; prove contaminated or incomplete evidence cannot restore automatic gates.

## 11. Hosted modes and operational recovery

- [ ] 11.1 Implement concurrent claims and transaction-scoped row policies; prove stale fencing, pooled-connection isolation, and workspace denial under concurrency.
- [ ] 11.2 Integrate the configured Dex or thin JWT path; pass issuer, audience, signature, expiry, key-rotation, membership revocation, and scoped-discovery cases.
- [ ] 11.3 Integrate the selected artifact store with durable receipts; prove missing-object refusal and interrupted-upload reconciliation.
- [ ] 11.4 Complete hosted Compose configuration and rehearse backup and restore; demonstrate recovery with retained task and artifact evidence.
- [ ] 11.5 Measure the declared hosted workload, queue fairness, retention, and recovery objectives; block hosted readiness if any release bound fails.

## 12. End-to-end documentation production

- [ ] 12.1 Add containerized ingress and packaged CLI, SDK, and MCP consumers; prove requests traverse the declared public routes and identity boundary.
- [ ] 12.2 Implement the HTTP/1.1, HTTP/2, HTTP/3, and declared MCP transport matrix; fail on fallback, certificate errors, and missing required consumers.
- [ ] 12.3 Define the complete delivered-document producer manifest and scenario contracts; reject uncovered pages and unsupported behavior claims.
- [ ] 12.4 Implement the recorder and staged page generation from asserted results and checked source inputs; prove a failed transport prevents version promotion.
- [ ] 12.5 Add credential exclusion, output scrubbing, screenshot privacy checks, and fixture labels; prove a seeded secret blocks delivery without leaking it in diagnostics.
- [ ] 12.6 Add independent repeat-generation and stale-output checks; reject manual edits and normalization that hides failures or proof status.
- [ ] 12.7 Build the generated documentation site and run browser, link, diagram, spelling, and language checks; prove broken evidence links prevent promotion.
- [ ] 12.8 Integrate generation and documentation browser acceptance into the full Docker gate; retain phase results and run every required phase without paid inference.

- [ ] 12.9 Pin ISO and STE writing rules, approved technical terms, and reader review; check all authored inputs and generated documentation, including MCP instructions.
- [ ] 12.10 Add negative language fixtures and retained rule reports; prove missing checks, forbidden word use, and unclear templates block promotion without altering exact commands.

## 13. Dashboard design and browser evidence

- [ ] 13.1 Record the public blog token and typography reference; add local light and dark tokens, licensed font assets, notices, and measured contrast checks.
- [ ] 13.2 Build shared navigation, workspace, filter, table, badge, timeline, and detail components; verify loading, empty, failed, stale, and denied states.
- [ ] 13.3 Connect scoped run, campaign, queue, message, catalog, and verification views to shared reads; reject foreign links without adding mutation authority.
- [ ] 13.4 Implement filter persistence, pagination, evidence navigation, and reconnect indicators; prove missing reports and disconnected streams cannot display success.
- [ ] 13.5 Run keyboard, focus, reduced-motion, narrow-layout, long-identifier, and contrast browser cases; retain actual interaction results.
- [ ] 13.6 Review visual baselines in the pinned browser and font environment; generate dashboard guides and public-safe screenshots only after interaction checks pass.

- [ ] 13.7 Implement complete authorized human lifecycle controls; prove dashboard and MCP parity and reject stale approvals.

- [ ] 13.8 Build the unified KB, work-inspection, steering, telemetry, settings, and update workspace; prove working controls rather than visual-only coverage.

## 14. Migration and cross-platform delivery

- [ ] 14.1 Implement preview-first legacy import including workflows; prove interruption resumes without duplicates, legacy changes, or SQLite dependencies in the v2 runtime.
- [ ] 14.2 Add storage-version refusal and rehearse rollback from a backup; prove incompatible runtimes cannot write newer formats.
- [ ] 14.3 Add the Docker authoring-to-campaign acceptance path with fake harnesses; prove restart recovery, proof gates, and retained decision evidence.
- [ ] 14.4 Generate all delivered operation, harness, recovery, and compatibility documents through registered end-to-end producers; pass site, browser, and text checks.
- [ ] 14.5 Run clean-install, mounts, MCP, authoring, restart, backup, restore, and upgrade acceptance on declared Mac hosts; retain actual host and image evidence.
- [ ] 14.6 Run the same acceptance path on declared Windows Docker Desktop and WSL 2 hosts; prove repository paths, permissions, and client pipes work.
- [ ] 14.7 Run acceptance on declared Linux hosts and complete both architecture results; record unavailable hosts as pending instead of inferred passes.
- [ ] 14.8 Run the complete scratch-pad-style Docker delivery flow, including documentation generation; report every deployment and host result without GitHub Actions or paid inference.

## 15. Native specification, backlog, delivery, and operations

- [ ] 15.1 Implement versioned specifications, designs, review, approval, supersession, and archival in MCP; reject conflicting edits without an external planning tool.
- [ ] 15.2 Link requirements through tasks, candidates, checks, releases, and incidents; prove changes invalidate affected approvals and evidence.
- [ ] 15.3 Implement priority ranks, reasons, dependencies, ownership, readiness, and audit history; reject blocked dispatch despite high priority.
- [ ] 15.4 Decompose specifications into pinned workflows and bounded assignments; prove priority changes preserve active work until explicit reconciliation.
- [ ] 15.5 Implement evidence-bound release candidates and authorization gates; reject missing proof, document, migration, or package evidence.
- [ ] 15.6 Implement health, incident, backup, restore, upgrade, and rollback operations with linked backlog recovery; retain uncertain effects instead of false closure.
- [ ] 15.7 Run Titan's own planning-to-operations journey without OpenSpec, sibling checkouts, or external planning services; test unavailable optional integrations.

## 16. Channels, blackboards, and multiplayer teams

- [ ] 16.1 Implement scoped channels, membership, threads, attachments, acknowledgements, and replay; reject foreign reads and distinguish receipt from acceptance.
- [ ] 16.2 Implement per-problem blackboards with linked specifications, hypotheses, tasks, evidence, and disputes; reject conflicting concurrent updates.
- [ ] 16.3 Add attributed people and harness participation, assignment, challenge, approval, pause, and dispute resolution; reject persona-based claims of independent review.
- [ ] 16.4 Register capabilities and coordinate local and remote teams under leases and repository grants; prove disconnection and reassignment fence stale attempts.
- [ ] 16.5 Implement shared alignment sessions and evaluator calibration gates; invalidate affected approvals when scope or evaluation policy changes.

## 17. Async streaming and measured scaling

- [ ] 17.1 Implement async operations, MCP streaming, and dashboard SSE through real ingress; prove incremental delivery and reject buffered streams.
- [ ] 17.2 Implement heartbeats, cross-replica cursor replay, retention-gap recovery, and live access checks; stop delivery after revocation.
- [ ] 17.3 Separate and bound API, ingestion, solver, inference, and repository workers; test slow subscribers, fair scheduling, and admission backpressure.
- [ ] 17.4 Measure the complete concurrent pipeline, replica loss, worker changes, contention, resource use, and recovery against declared objectives; report unsupported capacity claims as pending.

## 18. Full reference compliance and integrated delivery

- [x] 18.1 Inventory every scratch-pad capability and layer, Titan rule, and calibrated requirement before runtime implementation; map owners, acceptance, and evidence without scope cuts.
- [ ] 18.2 Implement blocking practice checks and negative fixtures across the TypeScript stack and monorepo; run required local gates without GitHub Actions or paid inference.
- [ ] 18.3 Execute complete human, local-harness, and remote-harness journeys through specification, ingestion, federation, SDK, dashboard, delivery, and operational recovery; include failures, concurrency, restart, and upgrade.
- [ ] 18.4 Produce the full compliance, fit-for-purpose, fit-for-use, and deliverability report; distinguish measured results, pending evidence, defects, and blocked release conditions.

- [ ] 18.5 Run complete steering, recalibration, telemetry, settings, discovery, upgrade, failure, and recovery journeys with installed SDK and browser consumers; generate their guides from the same results.

- [ ] 18.6 Implement reference product, service, plan, and feature catalogs with selective dependency plans; reject cycles, unknown services, and accidental private exposure.
- [ ] 18.7 Implement personal and company onboarding, invitations, seats, enrollment, delegation, workspace switching, and owner transfer; prove retry safety, current membership, and last-owner protection.
- [ ] 18.8 Implement reference free and manual billing, optional provider events, usage, entitlements, and scheduled commercial changes; prove duplicate safety and budget isolation with stubs and no charges.
- [ ] 18.9 Implement reference archive, export, hold, purge, and protected point-in-time recovery; prove retained-copy reporting and prevent restored deletions from returning.
- [ ] 18.10 Implement retained hosted fabric contracts alongside required Docker Compose; prove selective startup, private database transport, controller readiness, independent static applications, and measured recovery profiles.
- [ ] 18.11 Implement shared locale catalogs, formatting, fallback, customer preferences, and localized packages; prove missing keys fail and expanded or right-to-left layouts remain usable and isolated.

## 19. Whole-stack TypeScript and complete qualification

- [ ] 19.1 Enforce TypeScript ownership across services, workers, ingestion, orchestration, dashboard, CLI, SDK, plugins, tests, document generation, and release tooling; reject forbidden production dependencies with negative fixtures.
- [ ] 19.2 Qualify the complete TypeScript stack against the full inventory and predeclared workloads; report all worker costs, fitness, migration, proof integration, risks, and delivery evidence without reducing scope.

## 20. SDK and private local npm delivery

- [ ] 20.1 Generate the complete SDK from shared contracts; prove installed consumer parity for every lifecycle family, auth mode, async operation, error, and stream.
- [ ] 20.2 Build, pack, scan, upload, install, and test the SDK through a private local npm-compatible registry; retain integrity and block secret-bearing packages.
- [ ] 20.3 Implement separately authorized npm promotion of the exact verified tarball; prove private acceptance alone cannot cause an external upload.

## 21. Multiplayer recalibration and live steering

- [ ] 21.1 Add live agreement revisions and recalibration sessions with affected-work reports; invalidate stale evaluations and approvals.
- [ ] 21.2 Implement attributed steering directives for tasks, harnesses, workflows, and swarms; prove expected revisions and requested-to-applied state transitions.
- [ ] 21.3 Apply directives at declared checkpoints with lease, budget, cancellation, and external-effect reconciliation; test offline reconnect and stale result rejection.
- [ ] 21.4 Build plan-versus-actual inspection with participants, dependencies, knowledge, evidence, budget, and disagreements; reject unauthorized steering.

## 22. Mandatory OpenTelemetry and dashboard inspection

- [ ] 22.1 Instrument the complete lifecycle with traces, metrics, and structured logs; fail coverage when an expected stage emits no signals.
- [ ] 22.2 Propagate checked context through network, queue, retry, and harness boundaries; reject sensitive baggage and prove it never grants authority.
- [ ] 22.3 Bundle a collector and queryable telemetry backend with bounded export, retention, and sampling; test outage visibility and independent audit retention.
- [ ] 22.4 Add scoped dashboard trace, metric, and log views with workflow links and collector health; reject foreign-workspace queries.

## 23. Every dashboard capability and configuration control

- [ ] 23.1 Derive a complete control manifest from capability and settings registries; fail release on any missing usable dashboard control or unregistered configuration read.
- [ ] 23.2 Implement searchable guided settings with effective and desired values, origin, scope, defaults, help, dependencies, and secret replacement controls.
- [ ] 23.3 Add preview, field validation, expected revisions, authorization, audit history, and apply states; reject conflicts and unsafe cross-field combinations.
- [ ] 23.4 Implement managed apply and recovery for bootstrap, environment, restart, and deployment settings; prove the dashboard reports actual applied state after reconnect.

## 24. Rolling release discovery and self upgrade

- [ ] 24.1 Add scheduled trusted-feed checks and dashboard check-now with release notes and compatibility; report unavailable feeds as stale or failed.
- [ ] 24.2 Implement opt-in automatic-upgrade policy and manual dashboard operations with shared durable progress; prove disabled automation installs nothing.
- [ ] 24.3 Verify trusted signatures, digests, architecture, schema compatibility, evidence, and recovery resources; reject tampered or incompatible updates.
- [ ] 24.4 Implement exclusive upgrade journals, active-work drain, backup, migrations, rollout, health verification, resume, and compatible rollback; test crashes between phases.
- [ ] 24.5 Implement restricted deployment-controller plans and dashboard history, logs, traces, rollback, and reconnect; reject arbitrary commands without granting product containers Docker access.

## 25. Planned demand turns and Titan arbitration

- [ ] 25.1 Implement versioned demands and agreed turn graphs with dependencies, persona duties, evidence gates, grants, budgets, and scope-change review.
- [ ] 25.2 Implement durable turn states and structured human or helper requests with schemas, expiry, correlation, checked answers, and duplicate-safe parent resume.
- [ ] 25.3 Pin persona and executor assignments with exposure history; enforce independent challenger admission across local and distributed participants.
- [ ] 25.4 Implement reproducible falsification and correction rounds bound to candidate digests; invalidate affected checks and block unresolved work at declared limits.
- [ ] 25.5 Implement Titan arbitration with atomic revision guards, current evidence, reasons, and mandatory gates that cannot be bypassed; prove executable admission guards and model and test competing decisions.
- [ ] 25.6 Implement human review, escalation, recalibration, pause, and recovery; model and test stale responses, expired leases, and retained decision history.
- [ ] 25.7 Build complete delivery packets and distinct acceptance, publication, and deployed-verification gates; reject incomplete evidence and unauthorized external effects.
- [ ] 25.8 Deliver MCP, installed SDK, and dashboard turn controls with linked telemetry; run the complete multiplayer journey and generate guides from its passing results.

## 26. Independent plugins and ready to use integrations

- [ ] 26.1 Define versioned manifests, namespaces, wire schemas, compatibility, dependency resolution, and registry contributions; reject incompatible and colliding extensions.
- [ ] 26.2 Build a local extension conformance kit and impact selector with artifact-bound reports; prove unchanged core qualification is reused and hidden core changes select core gates.
- [ ] 26.3 Implement restricted Docker plugin workers, scoped access, credentials, and state; prove foreign secrets, core verdict writes, database ownership, and host socket access are denied.
- [ ] 26.4 Implement independent install, update, drain, migration, health, rollback, and removal journals; test privilege approval, active revision pins, crashes, and failed activation.
- [ ] 26.5 Implement authenticated provider ingress, durable acknowledgement, deduplication, cursor recovery, rate limits, loop prevention, and uncertain-write reconciliation with versioned provider fixtures.
- [ ] 26.6 Add dynamic dashboard controls, MCP discovery, installed SDK invocation, telemetry, and evidence inspection; prove plugin changes require no core or consumer rebuild.
- [ ] 26.7 Deliver the GitHub App adapter and full issue-to-reviewed-candidate journey with authorized write-back; test token expiry, revoked installation, bad signatures, and duplicate delivery without Actions.
- [ ] 26.8 Deliver the GitLab adapter for declared hosted and self-managed versions with issues, merge requests, token rotation, and verified webhook modes; test denied scope and instance isolation.
- [ ] 26.9 Deliver the Jira Cloud OAuth adapter with issue links, comments, priorities, transitions, renewal, and conflicts; test revoked consent, expired subscriptions, and forbidden transitions.
- [ ] 26.10 Deliver the Slack adapter with local Socket Mode, hosted HTTP delivery, linked threads, and scoped request responses; test actor mapping, replay, reconnect, and rate limits.
- [ ] 26.11 Deliver declarative and isolated-worker starters, package manifests, fixtures, and generated authoring guides; prove clean-consumer install, update, rollback, and removal without core edits.
- [ ] 26.12 Run complete provider and multiplayer journeys through documented mock servers and installed SDK clients. Reject contract drift and external connections; generate reports without live accounts or external publication.

## 27. Federated Titan networks and organization authority

- [ ] 27.1 Define installation identities, network agreements, join previews, and local or hosted membership; test local-to-hosted and hosted-to-hosted admission without merging private stores.
- [ ] 27.2 Implement authenticated outbound federation with Dex or checked JWT, encrypted transport, scoped grants, and key rotation; reject revoked identities while retaining optional local loopback login.
- [ ] 27.3 Implement scoped organization hierarchies, owning authorities, and authority terms; reject cycles, competing ownership, and attempts to expand member grants.
- [ ] 27.4 Assess and integrate a mature quorum protocol for replicated coordinator succession; prove PostgreSQL commit fencing and reject obsolete leaders without making member laptops automatic voters.
- [ ] 27.5 Implement graph projections with checked origin signatures, content digests, provenance, source rights, and receiver ingestion gates; prove copied claims do not inflate corroboration or leak private evidence.
- [ ] 27.6 Implement bounded graph events, snapshot recovery, cursors, deduplication, and revision disputes; test reordered delivery and incompatible schemas.
- [ ] 27.7 Implement retraction, sharing withdrawal, deletion markers, stale-copy status, and downstream invalidation; test disconnected receivers without claiming unconfirmed remote erasure.
- [ ] 27.8 Implement cross-Titan planned turns, leases, budgets, calibration, steering, independent challenges, and owner arbitration; reject stale results and duplicate settlement.
- [ ] 27.9 Implement partition and reconnect reconciliation with bounded pending contributions; prove private offline progress and refusal of new shared commitments without current authority.
- [ ] 27.10 Implement capability negotiation, suspension, leave, removal, and authority transfer with work draining and recovery; reject unsupported membership and interrupted transfer activation.
- [ ] 27.11 Model hierarchy, term fencing, revocation, graph invalidation, budgets, and partitions; retain failing variants and prove selected admission guards bound to running code.
- [ ] 27.12 Deliver every network control through MCP, API, installed SDK, dashboard, and scoped OpenTelemetry; test operator workflows and cross-installation trace links.
- [ ] 27.13 Run complete Docker network journeys with local and hosted Titans, nested organizations, malicious peers, partitions, quorum loss, retractions, upgrades, and restart; generate guides and retain actual host evidence.
- [ ] 27.14 Measure full federation workloads in the complete TypeScript release; report convergence, contention, capacity, failure recovery, and pending qualification without scope cuts.
