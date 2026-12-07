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
