## Why

Titan must provide a complete workspace where people and harnesses specify, prioritize, build, challenge, deliver, and operate software together. Its own MCP service must run that lifecycle without requiring OpenSpec or another planning service.

## What Changes

- Provide one application programming interface (API) and Model Context Protocol (MCP) registry for the full lifecycle, clients, skills, and documentation.
- Include knowledge base (KB), personas, skills, workflows, channels, problem blackboards, tasks, campaigns, evidence, and verification within that MCP.
- Add native specifications, priorities, backlog management, continuous delivery, and operations. OpenSpec import and export remain optional.
- Let people and harnesses calibrate, recalibrate, steer, pause, redirect, reassign, review, and resolve disputes, including during active distributed work.
- Let local and hosted Titans join networks, contribute work, and exchange permitted graph records under an agreed organizational authority.
- **BREAKING**: Require Docker Compose and PostgreSQL in every mode. Exclude SQLite from the v2 runtime, caches, locks, and coordination.
- Preserve separate user and project knowledge spaces. Mount explicit local folders for PostgreSQL, knowledge files, artifacts, backups, and telemetry.
- Make async work and server-sent events (SSE) mandatory, including durable replay, cancellation, bounded queues, and measured scaling.
- Make authentication optional for isolated local use and mandatory for distributed use, using Dex or a checked JSON Web Token (JWT) layer.
- Treat every scratch-pad capability and layer, plus Titan delivery practices, as mandatory. Keep the complete scope.
- Use TypeScript for the whole stack: services, workers, ingestion, orchestration, dashboard, CLI, SDK, plugins, tests, document generation, and release tooling.
- Deliver the generated SDK through a private local npm pipeline, with package consumers and registry installation tested end to end.
- Verify provider adapters through mocked servers and installed SDK clients against pinned provider contracts. Require no live accounts or sandboxes.
- Preserve the supplied ingestion research as minimum scope: provenance, corroboration, bounded formal checks, deterministic mutations, calibrated language evidence, and quarantine.
- Plan demands as bounded persona turns with structured requests, independent falsification, correction rounds, and Titan arbitration before acceptance and delivery.
- Add independently versioned plugins and declarative additions with stable contracts, scoped conformance, and updates without repeating whole-product qualification.
- Ship GitHub, GitLab, Jira Cloud, and Slack adapters plus tested extension starters and generated authoring guides.
- Require repository models, executable proofs for selected decisions, independent falsification, and evidence bound to accepted revisions.
- Deliver the complete dashboard using the sndv.xyz blog design, with prominent KB, workflow inspection, and every capability, setting, and configuration control.
- Require OpenTelemetry traces, metrics, and logs throughout the lifecycle, with local collection and scoped dashboard inspection.
- Check rolling releases automatically. Offer opt-in self-upgrade and manual dashboard upgrades with verified artifacts, work draining, recovery, and visible history.
- Generate every delivered document through passing end-to-end scenarios. Apply ISO 24495-1 and Simplified Technical English to authored and generated text.
- Prove complete journeys, concurrency, failures, recovery, upgrades, installed clients, and actual Mac, Windows, and Linux behavior. No GitHub Actions or paid inference in automation.
- Preserve legacy work, readable runs, and required execution behavior during migration. A partial slice cannot establish whole-product delivery.

## Capabilities

### New Capabilities

- `shared-operation-service`: One registry for API, MCP, clients, and every lifecycle operation.
- `versioned-swarm-catalog`: Complete KB, persona, skill, and workflow lifecycles with immutable revisions.
- `mcp-skill-workflow-authoring`: Built-in discovery, authoring, validation, publication, and pinned execution.
- `scoped-swarm-cooperation`: Local identity, distributed authentication, permissions, and controlled sharing.
- `durable-swarm-messaging`: Queues, messages, recovery, cancellation, and duplicate protection.
- `aligned-swarm-campaigns`: Agreed goals, bounded execution, independent challenges, and evidence-based decisions.
- `swarm-calibration`: Held-out evaluation, confidence calibration, and versioned release decisions.
- `source-grounded-ingestion`: Source provenance, corroboration, formal and language checks, quarantine, and retraction.
- `swarm-executor-delivery`: Harness integration, code evidence, local and hosted deployment, and safe migration.
- `verified-service-core`: Coordination models, selected executable proofs, and build-bound verification through MCP.
- `docker-swarm-deployment`: PostgreSQL-only Docker orchestration, cross-platform acceptance, and recovery evidence.
- `scenario-generated-documentation`: Generated guides, references, screenshots, and reports gated on passing checks.
- `swarm-dashboard-experience`: Blog-derived components, complete operational views, and tested human collaboration.
- `native-spec-delivery`: Native specifications, traceability, priorities, backlog, delivery, operations, and independent use.
- `multiplayer-problem-spaces`: Channels, problem blackboards, people, distributed harness teams, and alignment sessions.
- `async-swarm-scaling`: Mandatory streaming, replay, bounded workers, replica coordination, and measured capacity.
- `full-reference-delivery`: Complete reference compliance, engineering practices, integrated acceptance, and fitness reports.
- `runtime-language-assessment`: Whole-stack TypeScript ownership, checked dependency boundaries, and complete fitness and delivery evidence.
- `private-sdk-delivery`: Generated SDK, private local npm pipeline, installed consumers, and controlled promotion.
- `swarm-live-steering`: Multiplayer calibration, recalibration, live harness and swarm directives, and inspectable plan changes.
- `otel-swarm-observability`: Required telemetry, cross-process context, local collection, and scoped dashboard views.
- `dashboard-configuration-control`: Every capability and setting, effective configuration, validated edits, and managed apply plans.
- `rolling-release-upgrades`: Scheduled discovery, opt-in self-upgrade, manual controls, verified admission, and recovery.

- `titan-turn-arbitration`: Planned demands, durable persona turns, independent falsification, authoritative decisions, and evidence-bound delivery.

- `independent-titan-extensions`: Stable extension contracts, isolated workers, scoped qualification, independent updates, provider adapters, and executable examples.

- `federated-titan-network`: Local and hosted membership, organizational authority, shared work, graph exchange, partition recovery, and network controls.

### Modified Capabilities

None. Baseline specs remain legacy history. All v2 requirements stay in this single change.

## Impact

The existing monorepo, execution contracts, backend adapters, catalog, dashboard, tests, and delivery tooling need migration review. TypeScript covers the entire Titan-owned stack. SQL migrations, formal models, declarative infrastructure, and packaged vendor engines remain checked dependencies.

Every deployment includes Docker-managed PostgreSQL. Distributed modes add authenticated encrypted ingress. Worker pools, proof tools, document producers, a private registry, telemetry collection and storage, and a restricted update controller participate in the complete local delivery flow.

The sibling repositories provide mandatory capability and practice references, not runtime dependencies. Titan must work without those checkouts or an external planning tool. The TypeScript decision replaces the earlier four-language selection process. This decision does not establish implementation, release qualification, or production readiness.
