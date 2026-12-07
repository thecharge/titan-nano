## Decisions

- Passing a gate the same author wrote proves nothing. Each tool-backed layer uses an external tool installed as a dependency and run by its own command. Custom checks stay only for repository-specific rules.
- The required layers are written in the full-reference-delivery spec of the v2 change.
- Requirement: "Measured code quality and shared hook results".
- General layers: formatting, naming, nesting depth, performance, memory, integration, end-to-end, knowledge.
- Security layer: static code checks and secret scans.
- Test layers: mutation, behavior, property, chaos, fuzz, differential, metamorphic, monkey.
- Plan layers: requirements, falsification, crash recovery, formal proofs, regression, accessibility, SQL.
- The spec requires each layer bound to blocking commands and test files.
- Missing layers, commands or files fail the plan check.
- At commit `d582d920` 18 of the 24 registry entries have `commands: []`, which violates that requirement.
- Candidate tools to confirm against that list: Stryker (mutation), Semgrep (SAST), Drizzle with drizzle-kit (ORM, as in scratch-pad), fast-check (property), Playwright with axe-core (UX and accessibility), Dafny (formal).
- Restoration is by `git checkout bfaf1d89 -- <path>` or from `main`, then reconciled with v2 specs; nothing is rewritten from memory.
- Order: baseline, revert, restore, tools, components, UX, documentation, delivery.

## Zero downtime self delivery (R9)

### Findings on the current code

The upgrade operation in `packages/catalog/src/upgrades.ts` only moves a phase value and adds a journal row. It does not fetch an artifact, start a revision, run a migration or move traffic.

The migration start in `packages/catalog/src/migrations.ts` refuses to run when the database holds more changes than the code knows. An older revision therefore cannot serve a migrated database.

The specification for rolling release in the main change says a single instance can require downtime. The user ordered zero downtime on 2026-12-07. This change follows the order.

### Decisions

Updates use two revisions at once. The running revision keeps serving while a verified new revision starts beside it on the same database.

Migrations follow expand then contract. An older revision accepts a database with newer changes when each newer change is marked compatible. Destructive changes wait for a later revision.

Traffic moves only after the new revision passes its health check. The old revision then drains and stops. A failed health check leaves traffic on the old revision.

Titan runs this inside its own service. It uses verified artifacts stored in its state volume. It needs no host Docker access and accepts no client command.

The exact process handoff is a hypothesis until task 7.5 proves it with a probe that sends requests during the update.
