## 1. Baseline and revert

- [ ] 1.1 Unchecked all 274 tasks of pivot-to-shared-swarm-service-v2 (done 2026-12-07; verify count is 0).
- [ ] 1.2 Revert `bunfig.toml` and mutation timeout to `bfaf1d89` values (done in working tree; commit pending).
- [ ] 1.3 Install Dafny 4.11.0 and make `check:formal` pass or record the real failure.
- [ ] 1.4 Run the complete suite with PostgreSQL on a clean clone; record per-test pass and fail with timings.
- [ ] 1.5 Classify every file deleted by 461b9af3 as restored or deliberately removed with the user's approval.

## 2. Real QA tooling

- [ ] 2.1 Map each of the 24 spec layers to an external tool, a blocking command, a negative fixture and a report; the plan check fails any layer without a command.
- [ ] 2.2 Replace custom mutation script with the confirmed tool; kills require assertion failures.
- [ ] 2.3 Replace custom SAST script with the confirmed tool.
- [ ] 2.4 Introduce the confirmed ORM and migrate raw `transaction.unsafe` access.
- [ ] 2.5 Add property, fuzz and the remaining layer tools; delete `QaLayers` entries with `commands: []` unless a tool-backed command exists.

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
- [ ] 6.4 Requirement-by-requirement compliance table with proof for R1 to R8.
