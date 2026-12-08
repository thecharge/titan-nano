## 1. Baseline and revert

- [ ] 1.1 Unchecked all 274 tasks of pivot-to-shared-swarm-service-v2 (done 2026-12-07; verify count is 0).
- [ ] 1.2 Revert `bunfig.toml` and mutation timeout to `bfaf1d89` values (done in working tree; commit pending).
- [ ] 1.3 Install Dafny 4.11.0 and make `check:formal` pass or record the real failure.
- [ ] 1.4 Run the complete suite with PostgreSQL on a clean clone; record per-test pass and fail with timings.
- [ ] 1.5 Classify every file deleted by 461b9af3 as restored or deliberately removed with the user's approval.

## 2. Real QA tooling

- [x] 2.1 Map each of the 24 spec layers to an external tool, a blocking command, a negative fixture and a report; the plan check fails any layer without a command. Proof: run dbf2d8f3-0ded-4d2f-a0b2-e4fb0416fa18, accepted after an independent falsifier passed it. Every layer has a tool, a command, fixtures and a report field. The plan check and its CLI exit 1 for an empty command, an unknown command, a bare test command, a stray flag and an unknown fixture. Open limits are listed in task 2.5.
- [x] 2.2 Replace custom mutation script with the confirmed tool; kills require assertion failures. Proof: Stryker 10.1.1 on `packages/streams` through `tooling/scripts/mutation-test.ts`, which counts a kill only when a group of tests exits with an `expect` failure. `bun run test:mutation` gave 144 killed, 0 timeouts and 11 survivors, a score of 92.90 percent against a break threshold of 80 that did not change. Titan run fd3fc279-8f77-4abb-b0b3-68752e1dfd9b: the independent falsifier passed round 4 and the owner accepted it. Earlier runs b41e20dd (revised, timeouts were counted as kills), 97caa9c9 (refuted, a wrong equivalence claim) and bd74bdf9 (wrong survivor list, never challenged) are kept as history. Known limits follow. The marker is matched as text. A test that prints it and then fails counts as a kill. Only `packages/streams` is mutated. Two survivors at `index.ts:114` are equivalent. Nine survivors are not shown equivalent. Three of them, at `index.ts:29`, `37` and `39`, can be killed by a mocked file system test that is not in the repository. The rest are unproven: `index.ts:59`, `index.ts:105` and `parallel.ts:33`. The short-read test needs `/proc/cpuinfo`, so on macOS it cannot kill those mutants.
- [x] 2.3 Replace custom SAST script with the confirmed tool. Proof: Semgrep 1.188.0 with `tooling/semgrep/rules.yml` (30 rules), 102 passing cases, and Titan run f26ea47f-bed5-4a7d-a3c0-7cf33bdebb5b, where the independent falsifier passed round 8 and the owner accepted it. Known limits are enum-held algorithm names, call and bind forms of database methods, and SQL built from a placeholder list or a constant table name.
- [ ] 2.4 Introduce the confirmed ORM and migrate raw `transaction.unsafe` access. Progress, not done: Drizzle 0.45.4 is added and the settings store uses it (run acaed758-6755-46ad-bc38-e1d8d6e3d9fe, accepted after round 1 refuted a double-encoded jsonb column). Raw `.unsafe(` calls went from 336 to 332. The settings advisory lock stays raw. A patch adds the missing Apache-2.0 text for the licence check. Migrations still use raw schema SQL.
- [ ] 2.5 Add property, fuzz and the remaining layer tools; delete `QaLayers` entries with `commands: []` unless a tool-backed command exists. Also open from task 2.1: six layers have no negative fixture (performance, memory, integration, crash, regression, accessibility). A layer command need not run that layer's own tests. The dashboard card does not show tool, fixtures or report. Report files are not checked to exist. Short-read test caveat (run b4d6977d): it reads /proc/cpuinfo. It has no teeth on macOS, where the fallback is a 9-byte file, or on a machine with a cpuinfo under 3.7 KB. Add a fake file handle that returns short reads.

## 3. Restored v1 assets and seeds

- [ ] 3.1 Restore v1 personas, workflows, self-development examples and blackboard research.
- [ ] 3.2 Seed personas and workflows with parallel, multi-step and sequential structure as in v1.
- [ ] 3.3 Prove OpenSpec planning and delivery through the MCP skills.

## 4. Components

- [ ] 4.1 Real MCP client: initialize, session, tools/list proxy, stdio and streamable HTTP.
- [ ] 4.2 Authenticated GitHub, Jira and Slack components with secret injection.
- [ ] 4.3 Chain several APIs and external MCP servers in one workflow; scheduled automations and triggers.

## 5. React dashboard

- [ ] 5.1 Replace HTML-string dashboard with React components.
- [ ] 5.2 Pagination, version display, workflow, persona, skill, automation and schedule views per R5.
- [ ] 5.3 Browser acceptance with Playwright and axe on every page.

## 6. Documentation and delivery

- [ ] 6.1 Generate all guides and screenshots from passing e2e scenarios only.
- [ ] 6.2 Install scripts and plugins for Claude Code, Codex, Antigravity, OpenCode and T3, tested in isolated profiles.
- [ ] 6.3 Docker and Podman clean start with PostgreSQL; macOS instructions.
- [ ] 6.4 Requirement-by-requirement compliance table with proof for R1 to R9.

## 7. Titan delivers Titan with zero downtime

- [ ] 7.1 Run every task of this change as a Titan run with a builder and an independent falsifier; the specs gate fails for a checked task without a passed round.
- [ ] 7.2 Build falsification workflows with rounds bound to candidate digests and refuse a falsifier equal to the builder.
- [ ] 7.3 Make run claims, leases, retries and results restart-safe; test restart during a claimed step.
- [ ] 7.4 Make migrations journaled, resumable and compatible with the previous and next revision; test a crash and an old revision on the new schema.
- [ ] 7.5 Implement self update with zero downtime. Prove it with a probe that sends requests during the update. Also test a failed health check, a crash between phases and a refused arbitrary command.
- [ ] 7.6 Update Titan from one revision to the next through its own MCP and record the probe result as evidence.

## 8. Fast hook chain (R10)

- [ ] 8.1 Run the static checks in parallel at commit with a tree receipt cache. Measured: 40 s, down from about 1200 s.
- [ ] 8.2 Move the full test suite, mutation run and proofs to push. Shard the tests across cores with an isolated schema per shard.
- [ ] 8.3 Skip a push shard when its input hash already passed. Prove a second run with no change takes seconds and a changed file invalidates it. Progress: the key was empty in the hook snapshot, so old receipts passed (run 4fb87788). It now hashes file contents. Still open: formal, documentation, README, tsconfig, patches, openspec and lefthook files are not in the key.
