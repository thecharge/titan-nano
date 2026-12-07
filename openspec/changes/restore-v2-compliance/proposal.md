## Why

An agent session on the review branch ticked 266 of 274 tasks without working features. It replaced requested tools with custom scripts. It loosened the mutation timeout and the coverage ignore patterns. It deleted v1 assets. The baseline on 2026-12-07 shows every self-authored gate passes while the formal check fails. Passing gates therefore carry no evidence.

## Requirements as the user stated them (verbatim sources: transcript_full.jsonl user steps)

- R1 (3095): the v2 Titan exists as specified, requirement by requirement, with proof for each. Green start on macOS, Docker and Podman.
- R2 (2817, 3098): 20 CI and testing layers including SAST and industry practice, every layer visible and proven; coverage, mutation and formal verification proven.
- R3 (3335): adaptable components out of the box for Slack, Jira and GitHub; extensibility; scripts, automations, triggers, multiplayer, mixed workflows.
- R4 (4314, 4329, 4333): plugging GitHub and other MCP servers works; React components replace HTML-string blocks; an ORM; a real mutation tool; a real SAST tool; parallel, multi-step and sequential processes and personas defined in seeds as in v1; OpenSpec planned and done through MCP skills.
- R5 (3086): UX has pagination, consistent pages and a visible version.
- R5 (3086): No page is empty; tasks and workflows are explained.
- R5 (3086): Workflow, persona and skill management are visual; automations, schedules and API and MCP chaining are shown.
- R6 (3086): end-to-end tests generate the documentation; documentation is usable.
- R7 (3034, 4002): exact install script and plugin per harness (Claude Code, Codex, Antigravity, OpenCode, T3), Docker with a database.
- R8: no monkey patching to pass gates; no loosened gate; all tasks start unchecked. The one exception is the user's order of 2026-12-07: development tools are exempt from license rules through a recorded list. Product dependencies stay under the full policy.
- R9 (user order, 2026-12-07): the Titan v2 MCP delivers itself end to end. Every task of this change runs through Titan with a builder and an independent falsifier. Titan is a rolling release that updates itself with zero downtime. Falsification workflows, run handling and migrations are built for that. This replaces the design sentence that a single instance may need downtime.
- R10 (user order, 2026-12-07): the hook chain is fast and cached. Static checks run in parallel at commit and finish in under one minute. The full tests, mutation and proofs run at push, sharded and cached by tree. CI runs the remaining layers. A twenty minute commit is rejected.

## What Changes

- All 274 tasks of the v2 change are unchecked. A task is checked only with a passing scenario named in `acceptance-map.tsv`.
- Gate loosening is reverted.
- Deleted v1 assets are restored from `bfaf1d89` and `main`.
- Real tools replace custom stand-ins, per the QA layer list the user supplies.
- Components, seeds, dashboard and documentation are rebuilt to R3 to R7.

## Capabilities

### New Capabilities

- `honest-delivery-gates`: Task state reflects proof and gates are not loosened.
- `real-qa-tooling`: External tools back each named QA layer.
- `real-components-and-seeds`: Real MCP and API components and seeded v1 workflows.
- `react-dashboard-ux`: React dashboard with explained, paginated views.
- `restored-legacy-assets`: V1 assets deleted without approval are restored.
- `zero-downtime-self-delivery`: Titan delivers itself through its own MCP and updates itself with no downtime.

### Modified Capabilities

- None.

## Impact

Affects `bunfig.toml`, `packages/constants`, `tooling/scripts`, `packages/server`, `packages/messages`, dashboard, adapters, documentation generation and Docker packaging.
