# Steering, telemetry, configuration, and rolling updates

## Required outcome

Reader: an owner or developer reviewing the complete v2 scope. Purpose: locate live steering, telemetry, complete dashboard controls, and rolling-update requirements within the existing change.

This revision extends `pivot-to-shared-swarm-service-v2`. It creates no second change. All prior requirements and scenarios remain present. The complete agreed product remains mandatory. No runtime code, stack, container, database, or running service was changed or restarted.

## Required capabilities

| Requirement                                | Owning specs                                        | Acceptance evidence                                                                                           |
| ------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Multiplayer calibration and recalibration  | swarm-live-steering; swarm-calibration              | New agreement revisions, affected-work reports, held-out checks, and invalidated stale gates                  |
| Harness, workflow, and swarm steering      | swarm-live-steering                                 | Attributed directives, requested and applied states, checkpoints, reconnect, fencing, and uncertainty         |
| Knowledge for work inspection and steering | versioned-swarm-catalog; swarm-dashboard-experience | Prominent KB, provenance, corroboration, trust labels, context revisions, and workflow links                  |
| OpenTelemetry everywhere                   | otel-swarm-observability                            | Complete trace, metric, and log coverage across clients, service, workers, harnesses, and operations          |
| Telemetry in the dashboard                 | otel-swarm-observability                            | Scoped signal queries, cross-stage links, collector health, outage, privacy, and browser results              |
| Every capability and setting in dashboard  | dashboard-configuration-control                     | Registry-to-control coverage, working browser controls, search, validation, and generated guidance            |
| Every configuration change path            | dashboard-configuration-control                     | Effective and desired values, origin, scope, defaults, secret replacement, apply plans, history, and recovery |
| Rolling-release discovery                  | rolling-release-upgrades                            | Scheduled checks, check-now, available versions, compatibility, and unavailable-source reporting              |
| Opt-in self-upgrade and manual controls    | rolling-release-upgrades                            | Shared operation state, trusted artifacts, drain, backup, migration, health, rollback, and reconnect          |
| Restricted deployment authority            | rolling-release-upgrades; verified-service-core     | Approved controller plans, exclusive ownership, crash recovery, trace checks, and rejected arbitrary commands |
| Complete combined journey                  | full-reference-delivery                             | Installed SDK and actual browser checks across steering, settings, telemetry, update, and recovered work      |

Every scenario maps to a pending task in [the acceptance map](acceptance-map.tsv). A capability is not covered merely because a button renders. The declared action must work and recover through the shared contract. A setting requiring restart or deployment work still needs a dashboard edit and managed apply path. Secrets retain masked display and replacement controls; complete coverage does not require disclosure of stored credentials.

## Primary OpenTelemetry references

- [Signals](https://opentelemetry.io/docs/concepts/signals/) identifies traces, metrics, and logs as telemetry signals.
- [Collector](https://opentelemetry.io/docs/collector/) describes receiving, processing, and exporting telemetry to backends.
- [Context propagation](https://opentelemetry.io/docs/concepts/context-propagation/) explains carrying trace context between components and correlating logs with traces.

These references inform the proposed instrumentation and collector boundaries. They do not establish Titan instrumentation, a selected runtime SDK, or an implemented query backend. The design requires a collector plus actual storage and query capability; a collector alone is not the dashboard data store. Telemetry is not authority, proof, provenance, or a replacement for durable audit records. Sampling and exporter failure must leave authoritative work evidence intact and expose diagnostic gaps.

## Safety and completeness of steering

A directive records its author, reason, target, expected revision, requested effect, and permitted scope. The dashboard distinguishes requested, acknowledged, applying, applied, rejected, and uncertain states. Recalibration records a new agreement; it does not rewrite active attempts or relabel old results as current. Affected evaluator gates remain advisory or disabled until their required fresh evaluation passes. Disconnected harnesses receive retained directives on reconnect and cannot overwrite reassigned work. Unknown external effects require reconciliation rather than an invented successful pause or cancellation.

## Rolling release and deployment boundary

Automatic discovery and automatic installation are separate operations. Titan checks the configured source itself, reports availability, and offers manual dashboard upgrade. Automatic installation requires an explicitly enabled policy with scope, channel, schedule, and approval rules. Only trusted, verified, compatible artifacts enter the upgrade plan.

The restricted deployment controller is separate from ordinary product containers. It applies only approved installation plans and exposes no arbitrary shell through MCP. Durable journals preserve progress across service replacement, with explicit work drain, backup, migration, readiness, and recovery states. A failed migration cannot be repaired by blindly starting an older binary against incompatible data. Rolling release means ongoing version delivery; it does not promise zero downtime for a single-instance installation.

## Remaining delivery decisions and evidence

- Select and qualify the telemetry backend, retention, schema, runtime SDKs, and privacy rules.
- Select the trusted release feed, signature trust policy, upgrade compatibility rules, and controller bootstrap for every target host.
- Implement the full capability and settings registries and control-coverage manifest without exclusions.
- Verify the combined SDK, MCP, browser, telemetry, configuration, steering, and upgrade journey with failures and recovery.
- Generate the corresponding user and operator guides from those passing scenarios.

The user has since selected TypeScript for the whole owned stack. Complete qualification remains mandatory across the expanded scope. No live OpenTelemetry or upgrade run, deployment, npm publication, GitHub Actions run, or paid inference occurred in this revision.

## Revision verification record

- Strict OpenSpec validation passed, and all four planning artifacts are complete.
- The repository specification checker reported 79 files and zero plain-language findings, with zero specification errors across discovered changes.
- This change contains 23 capabilities, 123 requirements, 247 scenarios, and 147 pending implementation tasks.
- All 102 earlier requirement names and 205 earlier scenario names remain present.
- Every scenario has one matching pending acceptance-map row with a valid task owner.
- Separate plain-language checks of this report and development rules reported two files and zero findings.
- Repository documentation checks reported 97 files and zero findings. Links and heading targets passed.
- Scoped spelling reported 35 files and zero issues. Pinned document formatting passed.
- The Git index and unrelated tracked changes match the captured pre-revision fingerprints.
- Tracked diff checking and whitespace review of all 36 change files found no whitespace errors.

These are specification and selected document-rule results, not full ISO or STE compliance or completed product acceptance. Telemetry instrumentation, dashboard controls, live steering, controller bootstrap, and update recovery remain unimplemented and untested in this revision. All implementation tasks remain pending. The local runtime stack is unchanged.

The later [turn and arbitration revision](turns-and-arbitration.md) adds explicit demand planning, persona turns, falsification, and Titan delivery decisions.
