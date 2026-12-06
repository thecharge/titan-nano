## 1. Docker and PostgreSQL foundation

- [ ] 1.1 After completing the reference inventory and language decision, record the current commands, journal formats, dirty-work boundaries, and verification baseline; review the inventory before implementation.
- [x] 1.2 Define only the Titan server and PostgreSQL containers; reject extra application services and preserve the same pair in Helm charts and check readiness, persistent mounts, and database networking.
- [x] 1.3 Define PostgreSQL storage contracts and migrations in Docker; prove interrupted migration recovery without changing legacy storage.
- [x] 1.4 Inventory and replace SQLite storage, caches, locks, and coordination in the v2 dependency graph; prove a reintroduced dependency fails verification.
- [x] 1.5 Run storage contracts against real containerized PostgreSQL; prove conflict, duplicate delivery, and restart behavior in local and hosted configurations.
- [x] 1.6 Define local owner, local team, hosted owner, and hosted team configuration contracts; prove mode changes preserve workspace privacy.
- [x] 1.7 Add multi-architecture image and containerized MCP bridge definitions; prove protocol output excludes logs and privileged Docker access is absent.
- [x] 1.8 Implement user-home and project-space storage plans with explicit local PostgreSQL, knowledge, artifact, backup, telemetry, and configuration folders; reject unsafe paths and competing installation ownership.
- [ ] 1.9 Wire approved local folders into the two dedicated containers and dashboard inspection; prove replacement, missing mounts, permission refusal, relocation, and recovery on every declared host.

## 2. Shared service contracts

- [x] 2.1 Define operation schemas, errors, request keys, and expected revisions; pass schema and conflicting-request unit cases.
- [x] 2.2 Implement the registry and shared policy pipeline; pass identical allowed and denied calls through both adapter test fixtures.
- [x] 2.3 Add HTTP and MCP adapters with the installed SDK; pass protocol negotiation, output equivalence, and unsupported-client cases.
- [x] 2.4 Add bounded operation-status tools and optional Tasks mapping; prove reconnect works without the extension.
- [x] 2.5 Generate OpenAPI descriptions and typed client bindings; prove their schemas match the registry and MCP tool contracts.

- [x] 2.6 Expose every native lifecycle family through the one MCP registry; prove a fresh client needs no external planner.

- [x] 2.7 Add explicit API versions, declared aliases, SDK selection, and response checks; reject unsupported versions before dispatch and test contract output.
- [x] 2.8 Add bounded client retry, backoff, deadline, and cancellation; prove lost replies cannot duplicate writes and permanent errors never retry.

## 3. Formal verification foundation

- [x] 3.1 Run the executable-proof compatibility checks under the TypeScript runtime on both container architectures; retain proved output, exact arithmetic checks, and runtime dependencies.
- [x] 3.2 Define TLA+ coordination models and finite TLC configurations; check ownership, cancellation, revocation, budgets, specification invalidation, backlog readiness, blackboard conflicts, streams, and release authorization.
- [x] 3.3 Add deliberately broken model variants; prove each affected safety property yields a retained counterexample.
- [x] 3.4 Implement and prove executable grant intersection, lease-result acceptance, and budget arithmetic; generate or verify the executable modules used by the selected service runtime.
- [x] 3.5 Bind proof manifests to source, generated code, tool images, properties, and service builds; reject edited output, skipped verification, and forged reports.
- [x] 3.6 Add exact-value wrappers and transaction trace checks; reject invalid numeric input and compare real database transitions with the model.
- [x] 3.7 Expose approved verification requests, property discovery, reports, and counterexamples through HTTP and MCP; reject arbitrary commands and foreign proof paths.
- [x] 3.8 Add containerized proof and release gates; prove missing, stale, timed-out, and incomplete checks block publication and release.

- [x] 3.9 Model steering, configuration revision guards, upgrade ownership, admission, drain, and recovery; retain counterexamples and compare implementation traces.

## 4. Catalog and MCP authoring

- [x] 4.1 Implement create, get, list, search, update, and delete for all four catalog kinds; pass complete management and invalid-data cases.
- [x] 4.2 Retain immutable revisions and referenced history; pass pinned-input, stale-write, and referenced-deletion cases.
- [x] 4.3 Add skill dependency checks and persona tool requests; prove imported instructions cannot expand executor grants.
- [x] 4.4 Wire local CLI clients to the registry; complete a catalog round trip through CLI, HTTP, and MCP.
- [x] 4.5 Add workflow definitions, step contracts, and pinned dependencies to the catalog; prove invalid references and cycles produce field-level errors.
- [x] 4.6 Expose skill and workflow draft editing, validation, publication, and retirement through MCP; complete an authoring round trip without server-file access.
- [x] 4.7 Implement dry-run planning; prove it reports required permissions and budget without dispatch, file changes, model calls, or spending reservations.
- [x] 4.8 Require current validation and formal evidence at publication; prove editing either artifact invalidates the earlier reports.
- [x] 4.9 Add bounded import and export for skills and workflows; prove credentials stay excluded and retirement blocks new dispatch while retaining history.

- [x] 4.10 Integrate a scoped skill source into the MCP endpoint; prove a fresh client can discover, read, and author without separate installation.
- [x] 4.11 Generate operation skill guidance from the registry; reject stale contracts and prove authored instructions cannot change schemas or grants.
- [x] 4.12 Test native skill extension and ordinary tool parity with pinned SDK clients; prove revoked cached access discloses no protected content.

- [x] 4.13 Implement complete persona authoring, evaluation, publication, assignment, retirement, and history; reject inherited evaluation after a revision changes.

- [x] 4.14 Add prominent KB inspection and versioned knowledge attachment to work directives; prove source, trust, and evidence links survive steering.
- [x] 4.15 Preserve user and project KB scopes through MCP, SDK, CLI, dashboard, and storage; test combined queries, same-name entries, explicit promotion, and foreign-project refusal.

## 5. Identity and controlled sharing

- [x] 5.1 Add local owner identity, workspace membership, and revocation; pass authorized collaboration and revoked-member cases.
- [x] 5.2 Apply scoped reads to discovery, search, caches, artifacts, and events; pass foreign-identifier and cursor-isolation cases.
- [x] 5.3 Add revision-specific sharing and revocation; prove later revisions and private source artifacts remain hidden.
- [x] 5.4 Add repository-scoped executor grants; prove expiry and revocation reject subsequent service writes.
- [x] 5.5 Add remote-startup configuration checks; prove missing identity verification or encryption prevents unsafe startup.

- [x] 5.6 Add isolated local operation without authentication and optional login; reject unauthenticated distributed startup.
- [x] 5.7 Implement Dex or thin JWT verification with current membership checks; prove wrong issuers, invalid signatures, and revoked grants fail.

## 6. Durable tasks and messages

- [x] 6.1 Persist task transitions and transactional outgoing messages; pass crash-before-commit and crash-after-commit cases.
- [x] 6.2 Implement leases, renewal, fencing, and duplicate receipt records; pass duplicate-delivery and stale-result cases.
- [x] 6.3 Implement conversation sequences, cursor replay, and retention gaps; pass reconnect and expired-cursor cases.
- [x] 6.4 Add cancellation confirmation and uncertain-effect reconciliation; prove lost acknowledgements cannot cause an automatic unsafe repeat.
- [x] 6.5 Add payload limits, queue quotas, fair scheduling, and retry exhaustion; prove bounded growth and cross-workspace progress.

## 7. Connected harness slice

- [x] 7.1 Implement executor registration and outbound task claims; pass connected assignment and absent-executor cases.
- [x] 7.2 Adapt runner behavior to pinned tasks after replacing SQLite-bound persistence; prove grants, file claims, and checkpoint behavior remain binding.
- [x] 7.3 Connect Codex and Claude backend interfaces through injected test backends; pass assignment and reconnect cases without live inference.
- [x] 7.4 Retain candidate commitments and command evidence; prove a changed dependency invalidates earlier review.
- [x] 7.5 Add executor shutdown and restart reconciliation; prove uncertain attempts remain visible without inventing agent activity.

## 8. Aligned campaign slice

- [x] 8.1 Persist campaign briefs, revisions, approvals, and dependencies; prove changed acceptance rules require renewed approval.
- [x] 8.2 Add atomic budget reservations, settlements, deadlines, and retry limits; pass competing-reservation and exhaustion cases.
- [x] 8.3 Add pause, resume, and stop transitions; prove resume reconciles active attempts before further dispatch.
- [x] 8.4 Add build and independent challenge stages; retain a reproducible refutation and reject a renamed self-reviewer.
- [x] 8.5 Add authorized decisions and publication checks; prove missing evidence or conflicting checks block acceptance despite majority approval.

## 9. Source-grounded ingestion slice

- [x] 9.1 Persist sources, spans, contextual facts, candidates, and stage outcomes; pass duplicate-submission and interrupted-ingestion cases.
- [x] 9.2 Add source-coverage and original-claim checks; reject the omitted-deadline fixture before mutation scoring.
- [x] 9.3 Implement the bounded formal grammar and isolated solver process; pass contradictory-base, unsupported-quantifier, timeout, and resource-limit cases.
- [x] 9.4 Implement syntax-tree serialization and mutation classification; pass round-trip, compatible-weakening, and no-eligible-mutation cases.
- [x] 9.5 Implement span-aware prose mutations and strict evaluator batches; reject double negation, identifier edits, missing results, and invalid probability values.
- [x] 9.6 Implement version-checked acceptance, quarantine, conflicts, and source retraction; prove stale policy and retracted sources block trusted retrieval.

- [x] 9.7 Persist the provenance graph through source, extraction, evidence, decisions, and dependent work; prove upstream invalidation reaches downstream acceptance.
- [x] 9.8 Implement independent corroboration and contextual conflict reports; prove copied sources cannot inflate independent evidence.

- [ ] 9.9 Map the supplied ingestion research operators to bounded implementations and counterexamples; prove safe quantified AST mutation and exact numeric prose edits before complete qualification.

## 10. Calibration and gate release

- [x] 10.1 Define versioned evaluation datasets and exposure records; detect contaminated held-out cases.
- [x] 10.2 Implement false-acceptance, false-rejection, abstention, coverage, and uncertainty reports; verify calculations against labeled fixtures.
- [x] 10.3 Add predeclared domain policies and advisory defaults; prove unmeasured thresholds cannot enable automatic acceptance.
- [x] 10.4 Add evaluator-version invalidation and label adjudication; prove model changes and corrected labels require reassessment.
- [ ] 10.5 Select the first claim domain and obtain an authorized held-out evaluation; activate no automatic gate without its passing report.

- [x] 10.6 Add user-requested and drift-triggered recalibration; prove contaminated or incomplete evidence cannot restore automatic gates.

## 11. Hosted modes and operational recovery

- [x] 11.1 Implement concurrent claims and transaction-scoped row policies; prove stale fencing, pooled-connection isolation, and workspace denial under concurrency.
- [x] 11.2 Integrate the configured Dex or thin JWT path; pass issuer, audience, signature, expiry, key-rotation, membership revocation, and scoped-discovery cases.
- [x] 11.3 Integrate the artifact storage lifecycle from section 32 into hosted modes; prove missing-object refusal and interrupted-upload reconciliation.
- [x] 11.4 Complete the hosted two-container installation configuration and rehearse backup and restore; demonstrate recovery with retained task and artifact evidence.
- [ ] 11.5 Measure the declared hosted workload, queue fairness, retention, and recovery objectives; block hosted readiness if any release bound fails.

## 12. End-to-end documentation production

- [ ] 12.1 Add containerized ingress and packaged CLI, SDK, and MCP consumers; prove requests traverse the declared public routes and identity boundary.
- [ ] 12.2 Implement the HTTP/1.1, HTTP/2, HTTP/3, and declared MCP transport matrix; fail on fallback, certificate errors, and missing required consumers.
- [x] 12.3 Define the complete delivered-document producer manifest and scenario contracts; reject uncovered pages and unsupported behavior claims.
- [x] 12.4 Implement the recorder and staged page generation from asserted results and checked source inputs; prove a failed transport prevents version promotion.
- [x] 12.5 Add credential exclusion, output scrubbing, screenshot privacy checks, and fixture labels; prove a seeded secret blocks delivery without leaking it in diagnostics.
- [x] 12.6 Add independent repeat-generation and stale-output checks; reject manual edits and normalization that hides failures or proof status.
- [x] 12.7 Build the generated documentation site and run browser, link, diagram, spelling, and language checks; prove broken evidence links prevent promotion.
- [ ] 12.8 Integrate generation and documentation browser acceptance into the full Docker gate; retain phase results and run every required phase without paid inference.

- [x] 12.9 Pin ISO and STE writing rules, approved technical terms, and reader review; check all authored inputs and generated documentation, including MCP instructions.
- [x] 12.10 Add negative language fixtures and retained rule reports; prove missing checks, forbidden word use, and unclear templates block promotion without altering exact commands.
- [ ] 12.11 Generate the three-person job tutorial from passing results; show setup, prompts, calls, code changes, challenge rounds, diagrams, and screenshots in dashboard documentation.
- [x] 12.12 Replace stiff product wording with common words; check labels, messages, code names, guide inputs, and output without weakening checks or changing exact public identifiers.

- [x] 12.13 Generate product and package READMEs before staged checks; test quick start guides, guide links, hook order, rollback, and protection of unstaged edits.
- [x] 12.14 Add documentation authoring through MCP, API, SDK, streams, and dashboard; test permissions, versions, previews, check results, and blocked publication.

## 13. Dashboard design and browser evidence

- [x] 13.1 Record the public blog token and typography reference; add local light and dark tokens, licensed font assets, notices, and measured contrast checks.
- [x] 13.2 Build shared navigation, workspace, filter, table, badge, timeline, and detail components; verify loading, empty, failed, stale, and denied states.
- [x] 13.3 Connect scoped run, campaign, queue, message, catalog, and verification views to shared reads; reject foreign links without adding mutation authority.
- [x] 13.4 Implement filter persistence, pagination, evidence navigation, and reconnect indicators; prove missing reports and disconnected streams cannot display success.
- [x] 13.5 Run keyboard, focus, reduced-motion, narrow-layout, long-identifier, and contrast browser cases; retain actual interaction results.
- [ ] 13.6 Review visual baselines in the pinned browser and font environment; generate dashboard guides and public-safe screenshots only after interaction checks pass.

- [x] 13.7 Implement complete authorized human lifecycle controls; prove dashboard and MCP parity and reject stale approvals.

- [x] 13.8 Build the unified KB, work-inspection, steering, telemetry, settings, and update workspace; prove working controls rather than visual-only coverage.

## 14. Migration and cross-platform delivery

- [x] 14.1 Implement preview-first legacy import including workflows; prove interruption resumes without duplicates, legacy changes, or SQLite dependencies in the v2 runtime.
- [x] 14.2 Add storage-version refusal and rehearse rollback from a backup; prove incompatible runtimes cannot write newer formats.
- [ ] 14.3 Add the Docker authoring-to-campaign acceptance path with fake harnesses; prove restart recovery, proof gates, and retained decision evidence.
- [ ] 14.4 Generate all delivered operation, harness, recovery, and compatibility documents through registered end-to-end producers; pass site, browser, and text checks.
- [ ] 14.5 Run clean-install, mounts, MCP, authoring, restart, backup, restore, and upgrade acceptance on declared Mac hosts; retain actual host and image evidence.
- [ ] 14.6 Run the same acceptance path on declared Windows Docker Desktop and WSL 2 hosts; prove repository paths, permissions, and client pipes work.
- [ ] 14.7 Run acceptance on declared Linux hosts and complete both architecture results; record unavailable hosts as pending instead of inferred passes.
- [ ] 14.8 Run the complete scratch-pad-style Docker delivery flow, including documentation generation; report every deployment and host result without GitHub Actions or paid inference.

## 15. Native specification, backlog, delivery, and operations

- [x] 15.1 Implement versioned specifications, designs, review, approval, supersession, and archival in MCP; reject conflicting edits without an external planning tool.
- [x] 15.2 Link requirements through tasks, candidates, checks, releases, and incidents; prove changes invalidate affected approvals and evidence.
- [x] 15.3 Implement priority ranks, reasons, dependencies, ownership, readiness, and audit history; reject blocked dispatch despite high priority.
- [x] 15.4 Decompose specifications into pinned workflows and bounded assignments; prove priority changes preserve active work until explicit reconciliation.
- [x] 15.5 Implement evidence-bound release candidates and authorization gates; reject missing proof, document, migration, or package evidence.
- [x] 15.6 Implement health, incident, backup, restore, upgrade, and rollback operations with linked backlog recovery; retain uncertain effects instead of false closure.
- [x] 15.7 Run Titan's own planning-to-operations journey without OpenSpec, sibling checkouts, or external planning services; test unavailable optional integrations.

## 16. Channels, blackboards, and multiplayer teams

- [x] 16.1 Implement scoped channels, membership, threads, attachments, acknowledgements, and replay; reject foreign reads and distinguish receipt from acceptance.
- [x] 16.2 Implement per-problem blackboards with linked specifications, hypotheses, tasks, evidence, and disputes; reject conflicting concurrent updates.
- [x] 16.3 Add attributed people and harness participation, assignment, challenge, approval, pause, and dispute resolution; reject persona-based claims of independent review.
- [x] 16.4 Register capabilities and coordinate local and remote teams under leases and repository grants; prove disconnection and reassignment fence stale attempts.
- [x] 16.5 Implement shared alignment sessions and evaluator calibration gates; invalidate affected approvals when scope or evaluation policy changes.

## 17. Async streaming and measured scaling

- [x] 17.1 Implement async API operations, MCP streaming, skills protocol access, and dashboard SSE in the same server; prove incremental delivery and reject buffered streams.
- [x] 17.2 Implement heartbeats, cursor replay after server replacement, retention-gap recovery, and live access checks; stop delivery after revocation.
- [x] 17.3 Bound API, ingestion, solver, inference, and repository processing inside Titan; reject separate worker services and test fair scheduling and backpressure.
- [ ] 17.4 Measure the complete concurrent pipeline, server loss, module capacity changes, contention, resource use, and recovery against declared objectives; report unsupported capacity claims as pending.

## 18. Full reference compliance and integrated delivery

- [x] 18.1 Inventory every scratch-pad capability and layer, Titan rule, and calibrated requirement before runtime implementation; map owners, acceptance, and evidence without scope cuts.
- [x] 18.2 Implement blocking practice checks and negative fixtures across the TypeScript stack and monorepo; run required local gates without GitHub Actions or paid inference.
- [ ] 18.3 Execute complete human, local-harness, and remote-harness journeys through specification, ingestion, federation, SDK, dashboard, delivery, and operational recovery; include failures, concurrency, restart, and upgrade.
- [ ] 18.4 Produce the full compliance, fit-for-purpose, fit-for-use, and deliverability report; distinguish measured results, pending evidence, defects, and blocked release conditions.

- [ ] 18.5 Run complete steering, recalibration, telemetry, settings, discovery, upgrade, failure, and recovery journeys with installed SDK and browser consumers; generate their guides from the same results.

- [x] 18.6 Implement reference product, service, plan, and feature catalogs with selective dependency plans; reject cycles, unknown services, and accidental private exposure.
- [x] 18.7 Implement personal and company onboarding, invitations, seats, enrollment, delegation, workspace switching, and owner transfer; prove retry safety, current membership, and last-owner protection.
- [x] 18.8 Implement reference free and manual billing, optional provider events, usage, entitlements, and scheduled commercial changes; prove duplicate safety and budget isolation with stubs and no charges.
- [x] 18.9 Implement reference archive, export, hold, purge, and protected point-in-time recovery; prove retained-copy reporting and prevent restored deletions from returning.
- [ ] 18.10 Implement all retained hosted deployment contracts within the two-container boundary; prove module readiness, private database transport, embedded ingress, static application bundles, and measured recovery profiles.
- [x] 18.11 Implement shared locale catalogs, formatting, fallback, customer preferences, and localized packages; prove missing keys fail and expanded or right-to-left layouts remain usable and isolated.

- [ ] 18.12 Deliver installed Claude Code, Antigravity, and Codex registration, discovery, and tool-use acceptance with isolated profiles and documented model fixtures; generate reports that distinguish each verification level.
- [x] 18.13 Run the three-person CSV importer job through one MCP with separate identities; prove planning, assignments, agreement changes, challenge rounds, reconnect, shared knowledge, and private-note access.
- [x] 18.14 Reject catalog-only and single-user substitutes for the shared job; prove that stale results and persona renaming cannot satisfy independent review.

## 19. Whole-stack TypeScript and complete qualification

- [x] 19.1 Enforce TypeScript ownership across server modules, ingestion, dashboard, CLI, SDK, plugins, tests, document generation, and release tooling; reject forbidden production dependencies with negative fixtures.
- [ ] 19.2 Qualify the complete TypeScript stack against the full inventory and predeclared workloads; report all module and engine costs, fitness, migration, proof integration, risks, and delivery evidence without reducing scope.

## 20. SDK and private local npm delivery

- [x] 20.1 Generate the complete SDK from shared contracts; prove installed consumer parity for every lifecycle family, auth mode, async operation, error, and stream.
- [x] 20.2 Build, pack, scan, upload, install, and test the SDK through a private local npm-compatible registry; retain integrity and block secret-bearing packages.
- [x] 20.3 Implement separately authorized npm promotion of the exact verified tarball; prove private acceptance alone cannot cause an external upload.

## 21. Multiplayer recalibration and live steering

- [x] 21.1 Add live agreement revisions and recalibration sessions with affected-work reports; invalidate stale evaluations and approvals.
- [x] 21.2 Implement attributed steering directives for tasks, harnesses, workflows, and swarms; prove expected revisions and requested-to-applied state transitions.
- [x] 21.3 Apply directives at declared checkpoints with lease, budget, cancellation, and external-effect reconciliation; test offline reconnect and stale result rejection.
- [x] 21.4 Build plan-versus-actual inspection with participants, dependencies, knowledge, evidence, budget, and disagreements; reject unauthorized steering.

## 22. Mandatory OpenTelemetry and dashboard inspection

- [x] 22.1 Instrument the complete lifecycle with traces, metrics, and structured logs; fail coverage when an expected stage emits no signals.
- [x] 22.2 Propagate checked context through network, queue, retry, and harness boundaries; reject sensitive baggage and prove it never grants authority.
- [x] 22.3 Bundle telemetry collection inside Titan and queryable storage in PostgreSQL with bounded export, retention, and sampling; test outage visibility and independent audit retention.
- [x] 22.4 Add scoped dashboard trace, metric, and log views with workflow links and telemetry collection health; reject foreign-workspace queries.

## 23. Every dashboard capability and configuration control

- [x] 23.1 Derive a complete control manifest from capability and settings registries; fail release on any missing usable dashboard control or unregistered configuration read.
- [x] 23.2 Implement searchable guided settings with effective and desired values, origin, scope, defaults, help, dependencies, and secret replacement controls.
- [x] 23.3 Add preview, field validation, expected revisions, authorization, audit history, and apply states; reject conflicts and unsafe cross-field combinations.
- [x] 23.4 Implement hot reload and recovery for runtime, bootstrap, environment, and deployment settings. Prove changes apply without restarting Titan and show actual active values.

- [x] 23.5 Add hot feature switches with guided controls and retained history; check all transports, stale edits, permissions, active streams, and preserved data.

## 24. Rolling release discovery and self upgrade

- [x] 24.1 Add scheduled trusted-feed checks and dashboard check-now with release notes and compatibility; report unavailable feeds as stale or failed.
- [x] 24.2 Implement opt-in automatic-upgrade policy and manual dashboard operations with shared durable progress; prove disabled automation installs nothing.
- [x] 24.3 Verify trusted signatures, digests, architecture, schema compatibility, evidence, and recovery resources; reject tampered or incompatible updates.
- [x] 24.4 Implement exclusive upgrade journals, active-work drain, backup, migrations, rollout, health verification, resume, and compatible rollback; test crashes between phases.
- [x] 24.5 Implement built-in upgrade plans and dashboard history, logs, traces, rollback, and reconnect; reject arbitrary commands and unrestricted host Docker access.

## 25. Planned demand turns and Titan arbitration

- [x] 25.1 Implement versioned demands and agreed turn graphs with dependencies, persona duties, evidence gates, grants, budgets, and scope-change review.
- [x] 25.2 Implement durable turn states and structured human or helper requests with schemas, expiry, correlation, checked answers, and duplicate-safe parent resume.
- [x] 25.3 Pin persona and executor assignments with exposure history; enforce independent challenger admission across local and distributed participants.
- [x] 25.4 Implement reproducible falsification and correction rounds bound to candidate digests; invalidate affected checks and block unresolved work at declared limits.
- [x] 25.5 Implement Titan arbitration with atomic revision guards, current evidence, reasons, and mandatory gates that cannot be bypassed; prove executable admission guards and model and test competing decisions.
- [x] 25.6 Implement human review, escalation, recalibration, pause, and recovery; model and test stale responses, expired leases, and retained decision history.
- [x] 25.7 Build complete delivery packets and distinct acceptance, publication, and deployed-verification gates; reject incomplete evidence and unauthorized external effects.
- [x] 25.8 Deliver MCP, installed SDK, and dashboard turn controls with linked telemetry; run the complete multiplayer journey and generate guides from its passing results.

## 26. Independent plugins and ready to use integrations

- [x] 26.1 Define versioned manifests, namespaces, wire schemas, compatibility, dependency resolution, and registry contributions; reject incompatible and colliding extensions.
- [x] 26.2 Build a local extension conformance kit and impact selector with artifact-bound reports; prove unchanged core qualification is reused and hidden core changes select core gates.
- [x] 26.3 Implement restricted plugin execution inside Titan, scoped access, credentials, and state; prove foreign secrets, core verdict writes, database ownership, and host socket access are denied.
- [x] 26.4 Implement independent install, update, drain, migration, health, rollback, and removal journals; test privilege approval, active revision pins, crashes, and failed activation.
- [x] 26.5 Implement authenticated provider ingress, durable acknowledgement, deduplication, cursor recovery, rate limits, loop prevention, and uncertain-write reconciliation with versioned provider fixtures.
- [x] 26.6 Add dynamic dashboard controls, MCP discovery, installed SDK invocation, telemetry, and evidence inspection; prove plugin changes require no core or consumer rebuild.
- [x] 26.7 Deliver the GitHub App adapter and full issue-to-reviewed-candidate journey with authorized write-back; test token expiry, revoked installation, bad signatures, and duplicate delivery without Actions.
- [x] 26.8 Deliver the GitLab adapter for declared hosted and self-managed versions with issues, merge requests, token rotation, and verified webhook modes; test denied scope and instance isolation.
- [x] 26.9 Deliver the Jira Cloud OAuth adapter with issue links, comments, priorities, transitions, renewal, and conflicts; test revoked consent, expired subscriptions, and forbidden transitions.
- [x] 26.10 Deliver the Slack adapter with local Socket Mode, hosted HTTP delivery, linked threads, and scoped request responses; test actor mapping, replay, reconnect, and rate limits.
- [x] 26.11 Deliver declarative and isolated-plugin starters, package manifests, fixtures, and generated authoring guides; prove clean-consumer install, update, rollback, and removal without core edits.
- [x] 26.12 Run complete provider and multiplayer journeys through documented mock servers and installed SDK clients. Reject contract drift and external connections; generate reports without live accounts or external publication.

## 27. Federated Titan networks and organization authority

- [x] 27.1 Define installation identities, network agreements, join previews, and local or hosted membership; test local-to-hosted and hosted-to-hosted admission without merging private stores.
- [x] 27.2 Implement authenticated outbound federation with Dex or checked JWT, encrypted transport, scoped grants, and key rotation; reject revoked identities while retaining optional local loopback login.
- [x] 27.3 Implement scoped organization hierarchies, owning authorities, and authority terms; reject cycles, competing ownership, and attempts to expand member grants.
- [x] 27.4 Assess and integrate a mature quorum protocol for replicated coordinator succession; prove PostgreSQL commit fencing and reject obsolete leaders without making member laptops automatic voters.
- [x] 27.5 Implement graph projections with checked origin signatures, content digests, provenance, source rights, and receiver ingestion gates; prove copied claims do not inflate corroboration or leak private evidence.
- [x] 27.6 Implement bounded graph events, snapshot recovery, cursors, deduplication, and revision disputes; test reordered delivery and incompatible schemas.
- [x] 27.7 Implement retraction, sharing withdrawal, deletion markers, stale-copy status, and downstream invalidation; test disconnected receivers without claiming unconfirmed remote erasure.
- [x] 27.8 Implement cross-Titan planned turns, leases, budgets, calibration, steering, independent challenges, and owner arbitration; reject stale results and duplicate settlement.
- [x] 27.9 Implement partition and reconnect reconciliation with bounded pending contributions; prove private offline progress and refusal of new shared commitments without current authority.
- [x] 27.10 Implement capability negotiation, suspension, leave, removal, and authority transfer with work draining and recovery; reject unsupported membership and interrupted transfer activation.
- [x] 27.11 Model hierarchy, term fencing, revocation, graph invalidation, budgets, and partitions; retain failing variants and prove selected admission guards bound to running code.
- [x] 27.12 Deliver every network control through MCP, API, installed SDK, dashboard, and scoped OpenTelemetry; test operator workflows and cross-installation trace links.
- [ ] 27.13 Run complete Docker network journeys with local and hosted Titans, nested organizations, malicious peers, partitions, quorum loss, retractions, upgrades, and restart; generate guides and retain actual host evidence.
- [ ] 27.14 Measure full federation workloads in the complete TypeScript release; report convergence, contention, capacity, failure recovery, and pending qualification without scope cuts.

## 28. Final deployment and update constraints

- [x] 28.1 Reconcile every design, specification, acceptance map, and command with one server and one PostgreSQL database; reject extra application services and preserve the same pair in Helm charts.
- [x] 28.2 Implement checked updates for all managed packages, third-party dependencies, and PostgreSQL; prove backup, compatibility, failed-update recovery, and opt-in policy behavior.
- [ ] 28.3 Expose every command through user controls and generated documentation; prove installed SDK, skills, MCP, API, and browser journeys generate the complete checked guides.

## 29. Find and start an installed Titan

- [x] 29.1 Deliver the shared about contract, dashboard page, access checks, and basic health results.
- [x] 29.2 Deliver installed bootstrap, start, doctor, and about commands with private user and project storage.
- [x] 29.3 Check installed clients, both container command paths, failed starts, and generated usage guides before promotion.

- [x] 29.4 Deliver Titan mode, current connection skills, project reminders, and explicit user opt-out. Check installed OpenCode and T3 Code discovery and work calls with isolated profiles.

- [x] 29.5 Deliver versioned OpenCode work adaptation beyond installation; test assignments, personas, skills, challenge rounds, knowledge updates, opt-out, and interrupted replies.

## 30. Complete workflow and script lifecycle

- [x] 30.1 Add script catalog schemas and full authoring operations; check permissions, revision history, import, export, and retirement through MCP and API.
- [x] 30.2 Add language profiles and executor toolchain checks; prove missing tools never block draft authoring and unready scripts cannot execute.
- [x] 30.3 Add persona, skill, script, and knowledge bindings with typed inputs and outputs; reject broken references and retain exact run revisions.
- [x] 30.4 Implement serial and parallel scheduling, joins, deadlines, retries, backoff, errors, and recovery; test restart and uncertain external effects.
- [x] 30.5 Implement controlled script and workflow emulation; check repeatable results and refuse effects outside the declared test boundary.
- [x] 30.6 Record people, agent sessions, task and turn assignments, current grants, and scoped knowledge outputs; reject expired ownership and private context leaks.
- [x] 30.7 Add the script editor and live run dashboard; test syntax colors, missing tools, assignment inspection, errors, reconnection, and revoked access.
- [x] 30.8 Add required formal reports and matching runtime checks for scheduling, ownership, permissions, retries, and result acceptance; reject stale or missing proof.
- [ ] 30.9 Generate complete script and workflow guides from passing installed-client and browser tests; distinguish mocked execution from actual language execution.

## 31. Usable authoring and complete starter journeys

- [x] 31.1 Repair saved and live workflow diagrams; test field edits, removed steps, invalid drafts, and narrow layouts.
- [x] 31.2 Add Markdown controls, safe live previews, and script editing; test source sync and refused active content.
- [x] 31.3 Add keyboard menu controls, list filters, and paginated reference pickers; prove API, MCP, SDK, and dashboard agreement.
- [x] 31.4 Show SSE connection state, last update, replay, and reconnect; test denied access and retained unsaved edits.
- [x] 31.5 Add template catalog authoring and rendering; test Slack, Jira, email, Markdown, and typed missing-field errors without sending messages.
- [x] 31.6 Add versioned starter manifests and removal records; test cold install, repeated startup, upgrade, edited starters, and checked hard reset.
- [x] 31.7 Run a script-only SQL-to-Python workflow and produce CSV, PSV, and TSV outputs; inspect actual execution, error cases, and exact file hashes.
- [x] 31.8 Run three installed harnesses for two users on one Titan; test backlog agreement, messages, tasks, challenges, and private knowledge boundaries.
- [x] 31.9 Repeat that journey across three Titans and across three Titans with a hosted coordinator; test disconnects and expired authority.
- [ ] 31.10 Record scrubbed real harness traces for repeat tests without new model calls; reject changed contracts and generate the tutorials.
- [ ] 31.11 Deliver Helm charts and local image commands for one Titan and PostgreSQL; test rendered resources, real installation, persistent state, and failed readiness.
- [ ] 31.12 Generate dashboard, recipe, starter, multiplayer, federation, and Kubernetes guides from passing end-to-end checks; retain screenshots and proof limits.

## 32. User and project artifacts

- [x] 32.1 Add registered user and project roots and artifact index migrations; prove scope isolation and retained files after container replacement.
- [x] 32.2 Build the local folder adapter with checked writes and revision reads; reject traversal, symbolic link escapes, and overlapping private roots.
- [x] 32.3 Build the S3-compatible adapter with pinned SDK and endpoint checks; test MinIO and RustFS contract profiles through isolated mocks.
- [x] 32.4 Add bounded upload sessions, streaming downloads, range reads, and conditional requests; prove checksums, quotas, cancellation, and repeat-safe completion.
- [x] 32.5 Recover interrupted uploads, indexing, and deletion after restart; prove scoped cleanup and checked file and database backup restoration.
- [x] 32.6 Register artifact search, metadata edits, revision reads, deletion, and transfer operations across API, MCP, SDK, and skills; prove denied access and checked ingestion links.
- [x] 32.7 Add accessible artifact browser, transfer controls, safe previews, and live events; prove storage settings change without restarting Titan or losing prior revisions.
- [ ] 32.8 Generate storage guides from passing installed-client and browser journeys; include telemetry, negative cases, diagrams, commands, SDK examples, screenshots, and provider limits.

## 33. Native automations and schedules

- [x] 33.1 Add versioned automation schemas, revision storage, grants, full authoring, import and export; test stale edits, private scope, and absent toolchains.
- [x] 33.2 Add approved and active revision state with explicit activation policies; test disabled defaults, grants, and hot enable and disable.
- [x] 33.3 Add separate schedule records and full authoring controls for cron, intervals, and one-time dates; test independent schedules and revision conflicts.
- [x] 33.4 Pin and assess the calendar parser and time-zone data; test shared preview and execution, invalid input, daylight-saving gaps, and repeated times.
- [x] 33.5 Add registered signal ingress with checked identities, filters, typed input, stable keys, and durable receipts; test duplicates and forged events.
- [x] 33.6 Implement bounded schedule admission inside the single server with PostgreSQL transactions and occurrence keys; test clock changes, restart, and missed-run policies.
- [x] 33.7 Bind script, workflow, and plugin actions to the shared executor contracts; test actual script output, pinned workflow results, and unavailable targets.
- [x] 33.8 Add durable harness job signals and restricted launch capabilities; test reconnect, acknowledgement, leases, budgets, and stale completion.
- [x] 33.9 Enforce current execution grants, protected credentials, loop limits, bounded resources, and workspace fairness; test hostile input and revoked access.
- [x] 33.10 Add visible retries, backoff, deadlines, cancellation, and uncertain-effect recovery; test duplicate email prevention and exhausted attempts.
- [x] 33.11 Add plan preview, controlled emulation, and separately authorized live tests; prove emulation sends no live effects and changes no schedule cursor.
- [x] 33.12 Register all automation operations through HTTP, OpenAPI, MCP, skill guidance, installed SDK, and replay streams; test parity and hot feature switches.
- [x] 33.13 Build accessible automation and schedule forms with filters, action pickers, preview, tests, and live run inspection; test narrow screens and keyboard use.
- [x] 33.14 Add scoped audit and OpenTelemetry records and backup migrations; test redaction, checked restore, disabled restored copies, and failed upgrades.
- [x] 33.15 Model and verify duplicate admission, ownership fences, disable, restart, and uncertain effects; bind selected executable guard proofs and reject stale reports.
- [ ] 33.16 Generate complete automation guides from passing script, cadence, mocked mail, summary, harness, installed-client, and browser journeys; block failed outputs.

## 34. Capability discovery and recorded harness checks

- [x] 34.1 Expose registry-based capability discovery through HTTP, MCP, SDK, and the dashboard; prove contract parity, current grants, hot switches, bounded pages, and denied requests.
- [x] 34.2 Record scrubbed hook and connection skill snapshots for all declared harnesses; prove repeat checks, opt-out, scope, and generated guides with explicit native session limits.

## 35. Private spaces, duplicate checks, and recovery limits

- [x] 35.1 Enforce private defaults and explicit item grants for every catalog, history, event, reference, cache, artifact, and activity path; prove cross-user denial.
- [x] 35.2 Add project authoring, membership, selection, and explicit team and project sharing; prove separate projects on one server through every client surface.
- [x] 35.3 Add exact content and object deduplication plus reviewed and reversible merge plans; test concurrent imports, private matches, retained links, and retries.
- [x] 35.4 Store failed jobs, attempts, safe replay, and stable effect keys in PostgreSQL; test exhausted retries, restarts, grants, and visible dashboard recovery.
- [x] 35.5 Enforce saved cause chains and depth, step, time, attempt, and repeat limits across workflows, automations, knowledge, ingestion, and federation; test loops and emulation.
- [x] 35.6 Add measured size, decision, and duplicate code checks to existing format, spelling, dead code, formal, and mutation gates; test allowed code and blocked regressions. Enforce the same rules for tests and scripts. Bind every required QA layer to checked jobs and fixtures. Test missing layers and safe commit preparation.
- [x] 35.7 Reuse scoped successful hook results with runtime checks, expiry, bounded private storage, and fresh push secret scans; test corruption, failure, and linked worktrees.
- [ ] 35.8 Generate private-space, sharing, merge, failed-job, loop, and hook guides from passing client and browser journeys; include screenshots and explicit proof limits.

## 36. Safe reports and dependency licenses

- [x] 36.1 Deliver masked bug and feature drafts through MCP, API, installed SDK, and dashboard; test private security routes, denied access, invalid input, and generated guides.
- [x] 36.2 Check direct and indirect package terms and retained text; resolve findings, reject stale records, and verify notices in server, SDK, plugin, and image outputs.
- [ ] 36.3 Qualify runtime, PostgreSQL image, system package, font, and external harness terms; retain review records and separate these results from package checks.

## 37. Script, API, and MCP components

- [x] 37.1 Add scoped versioned component authoring and configuration controls for scripts, API adapters, and HTTP and local MCP servers; test every client and draft side-effect refusal.
- [x] 37.2 Implement checked connection discovery and route contracts for tools, resources, and prompts; test protocol versions, collisions, grants, secret references, and hot config changes.
- [x] 37.3 Route script, API, and MCP operations inside Titan with bounded execution, cancellation, durable progress, and uncertain-effect recovery; prove restart and revoked access behavior.
- [x] 37.4 Deliver settings, health, grants, history, inspection, and recovery pages for every component and adapter; prove API, MCP, SDK, and stream parity.
- [ ] 37.5 Generate complete component guides from clean installed-client and browser journeys; include screenshots, diagrams, code examples, updates, rollback, and removal.
- [x] 37.6 Reuse durable jobs and request keys for every component; test restart, lost replies, database loss, stream gaps, and unknown external outcomes without duplicate dispatch.
- [x] 37.7 Add bounded fault isolation, delayed retries, connection recovery checks, and recovery controls; prove unrelated progress, cancellation, revoked access, and stale-result refusal.
- [x] 37.8 Model component recovery and compare runtime traces; measure recovery and data loss, then generate fault guides from passing installed-client and browser journeys.
