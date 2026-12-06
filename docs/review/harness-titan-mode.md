# Use Titan mode in a harness

Titan mode guides a harness to use Titan for shared project work. An explicit user request to work without Titan takes precedence. Reminders do not grant permission or prove that work passed review.

Use `bun run titan client-config opencode http://127.0.0.1:7733` to inspect the OpenCode connection before installation. This output uses the checked OpenCode 1.15.13 format. Later major versions need their own adapter checks.

## Install for one project and profile

Start Titan and check its dashboard address first. Use an absolute project folder and an explicit profile home. The profile home is the folder that normally contains your harness settings folders.

```bash
bun run titan client-install opencode http://127.0.0.1:7733 /work/my-project /home/me
bun run titan client-install t3code http://127.0.0.1:7733 /work/my-project /home/me
```

The other client names are `codex`, `claude`, and `antigravity`. Each installation keeps unrelated settings. Conflicting Titan entries, malformed settings, and symbolic links cause refusal. Review a refusal before changing existing files. An interrupted write can leave a partial installation. Repeat the command with the same arguments to finish it.

The installer creates a project connection guide at `.agents/skills/titan/SKILL.md`. It tells the harness to connect and read the native skill. It does not contain a second work catalog.

A new workspace includes the `Work through Titan` skill. Use `skills_list` to find it and `skills_read` to read it. Its instructions cover versions, retries, permissions, review, recovery, and reporting. You can edit or remove it through catalog operations. A restart preserves those changes. Existing workspaces do not gain seed records on restart.

Catalog skills, personas, workflows, and knowledge remain in Titan MCP. Other required starter workflows and skills remain unfinished.

| Client           | Settings below the profile home  | Reminder path                                 |
| ---------------- | -------------------------------- | --------------------------------------------- |
| Codex            | `.codex/config.toml`             | `.codex/hooks.json`                           |
| Claude Code      | `.claude.json`                   | `.claude/settings.json`                       |
| Antigravity      | `.gemini/config/mcp_config.json` | Provider hooks remain unverified              |
| OpenCode 1.15.13 | `.config/opencode/opencode.json` | `.config/opencode/plugins/titan.js`           |
| T3 Code          | `.t3/userdata/settings.json`     | Use the selected provider's checked hook path |

These paths use the usual profile layout. Custom configuration roots need separate installation checks. The installer does not change shell settings or export environment variables. Codex uses `CODEX_HOME` when you set it. Select the matching profile when you launch a harness.

Codex and Claude receive session-start, prompt, and post-tool reminders. Review and trust native hooks through the harness controls. OpenCode receives request context and post-tool reminders through its plugin. Reminders skip Titan tool results and work outside the selected project. The hook reads no transcript and makes no network call. It does not send prompts or tool results to Titan.

## Turn reminders on or off

```bash
bun run titan client-mode status /work/my-project
bun run titan client-mode off /work/my-project
bun run titan client-mode on /work/my-project
```

The next hook call reads the saved mode. Titan does not restart. Repeating installation preserves an explicit off setting. A request to work without Titan applies to that request even when project reminders remain enabled. The harness must respect that instruction.

```mermaid
flowchart TD
  User[Read the user request] --> Choice{User chose no Titan?}
  Choice -->|Yes| Direct[Work without Titan]
  Choice -->|No| Mode{Titan mode enabled?}
  Mode -->|No| Direct
  Mode -->|Yes| About[Check Titan about and current tools]
  About --> Skills[Read selected skills and work records]
  Skills --> Work[Do authorized work and checks]
  Work --> Report[Record results with current versions]
```

## T3 Code and provider sessions

T3 Code reads shared servers from `<t3-home>/userdata/settings.json`. The installer assumes the usual `.t3` folder under the named profile home. For a custom T3 home, use the documented settings path and review the generated MCP entry.

T3 passes shared MCP servers to its agents. Its documentation says agent sessions receive changes when they next start. This is a harness session refresh, not a Titan server restart. T3 does not receive an invented native hook file. Install the selected Codex or Claude hook setup in the same profile when you use that provider.

OpenCode 1.x receives T3 shared servers only when T3 starts its OpenCode server. A separately hosted OpenCode server needs its own Titan setup.

## Check the connection and limits

Ask the harness to call Titan's `about` tool, then `skills_list`. Confirm the dashboard URL and actual tools. Read a selected skill with `skills_read`. Report a missing connection instead of claiming that Titan recorded work.

The current Titan server lacks the complete shared backlog, orchestration, review gates, and federation. The connection skill describes the intended work loop and requires discovery of actual tools. Installation alone does not establish that the full development loop works.

Tests use temporary profiles. OpenCode configuration and the generated hook are checked locally. A running T3 Code session, native hook trust screens, live model choices, macOS, and Windows remain untested.

See the [OpenCode 1.x plugin rules](https://opencode.ai/v1/docs/plugins/), [Codex hook rules](https://learn.chatgpt.com/docs/hooks), and [T3 shared MCP settings](https://github.com/pingdotgg/t3code/blob/main/docs/user/tools.md).

## Test results

Producer: `harness-titan-mode`.

The installer wrote scoped MCP settings and the Titan connection skill in temporary folders. Startup and post-tool reminders stopped after mode was disabled and stayed disabled after installation was repeated. OpenCode read the generated configuration. Its generated hook preserved tool output and respected project scope and mode changes. T3 Code configuration follows its documented shared settings format. A running T3 Code session was not tested. Native hook trust and live model choices remain untested. The full Titan development loop is unfinished. Per-harness snapshots retain scrubbed settings, the connection skill, scripted hook events, opt-out, project boundaries, and OpenCode plugin output. They use no paid model calls. Snapshots replay expected event contracts. They do not prove that each native harness emits those events or runs hooks in a live session.

Runtime: Bun 1.4.5.

Input SHA-256: `3b2771bc53fa8cbb6b62fe83b137f29259ffea9e12afbf26d8bfedddaae47a67`.

This output remains staged. The complete documentation gate has not passed.

## Repeat recorded hook checks

The E2E suite compares per-harness snapshots of scrubbed configuration, the connection skill, and scripted hook events. The connection skill calls `capabilities_list` after `about` and reads working skills from the MCP catalog.

```bash
bun test testing/e2e/commands/harness.test.ts testing/e2e/server/discovery.test.ts
```

The snapshots cover startup, tool completion, explicit opt-out, repeated installation, project boundaries, and calls to Titan itself. They use expected event fixtures without paid model requests. The events do not prove that each native client emits those events in a running model session. OpenCode additionally loads its generated plugin and checks its hook functions. T3 Code remains a configuration fixture without a running native session. Review snapshot changes before accepting them. Do not replace expected results to hide a failure.

Each harness also gets a scripted MCP session against the real server and PostgreSQL. The session discovers capabilities, creates a skill, lists it, and reads its saved revision. Saved snapshots include the operation contract hash. Changed schemas fail the comparison. This session does not claim that a native model selected the calls.
