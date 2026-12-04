# titan/

by [Radoslav Sandov](https://sndv.xyz)

Titan is a Model Context Protocol (MCP) server for people and coding agents. It has a web application programming interface (API), event streams, built-in skills, and a dashboard.

Each installation uses one Titan server and one PostgreSQL database. The server owns the product features. Skills are part of the server.

## What you can do today

| Need                       | Use Titan for                                                                     |
| -------------------------- | --------------------------------------------------------------------------------- |
| Keep instructions together | Author and version skills and personas in the same MCP server.                    |
| Record what you learned    | Save scoped draft knowledge with source links and saved versions.                 |
| Plan repeatable work       | Author workflows, claim saved tasks, and record results from connected harnesses. |
| Connect your tools         | Use the same operations through API, MCP, SDK, and dashboard.                     |
| Inspect changes            | Read saved events, activity records, settings history, and basic health checks.   |

## Current state

V2 is under development. It is not a complete release.

You can create, read, search, update, and delete draft knowledge notes, skills, personas, and workflow definitions. A persona describes an agent's role. A workflow definition describes its planned steps.

The dashboard has forms, JSON highlighting, Markdown previews, workflow diagrams, settings, activity records, and documentation. The About page shows the server version, dashboard address, and basic health checks.

Saving a workflow does not start work. Start a saved run to let connected harnesses claim its tasks and report results. Titan records task ownership, time limits, retries, and history. It does not execute scripts on this host. Saving a knowledge note does not prove that its claims are correct.

You can also save script drafts and render templates with typed fields and fixed saved versions. Rendering sends no message and executes no code. Missing compilers do not block script authoring.

Script execution, complete script declarations, workflow template binding, source checks, team coordination, server networks, formal proofs, adapters, and automatic updates remain unfinished. Saved task reports still require independent review; they do not grant release approval. The full requirements remain in `openspec/changes/pivot-to-shared-swarm-service-v2/`.

## How the parts connect

The web API and MCP tools use the same operation definitions and access checks. The software development kit (SDK) calls the web API. The command line starts or inspects the same server.

```mermaid
flowchart LR
  Person[Person] --> Dashboard
  Agent[Coding agent] --> MCP
  Client[SDK client] --> API
  subgraph Titan[One Titan server]
    Dashboard[Dashboard] --> Operations[Shared operations]
    MCP[MCP tools] --> Operations
    API[Web API and streams] --> Operations
  end
  Operations --> Database[(PostgreSQL)]
```

Titan uses TypeScript for its own code. It runs with Bun. PostgreSQL stores the current catalog, saved versions, settings, and activity records.

## Start a local preview

These commands apply to the v2 review checkout.

Use the Bun version in `package.json`. Start Docker or Podman before setup. Set `TITAN_CONTAINER_ENGINE=podman` if you use Podman.

```bash
bun install --frozen-lockfile
bun run hooks:install
bun run titan bootstrap
bun run titan start
```

Bootstrap creates private settings under `~/.titan/server-v2`. It prepares one PostgreSQL container unless you set `TITAN_DATABASE_URL` for an existing database. To choose another state folder, set `TITAN_STATE_DIRECTORY` before setup and startup.

Keep the start command running. In another terminal, ask the server for its dashboard address:

```bash
bun run titan about
```

Open the returned `dashboardUrl`. The default address is `http://127.0.0.1:7733/dashboard`.

```bash
curl --fail http://127.0.0.1:7733/about
curl --fail http://127.0.0.1:7733/capabilities
bun run titan doctor
```

About reports basic checks for this installation. A ready reply does not mean that all v2 requirements have passed.

## Use the API and SDK

After startup, read the running server's version and dashboard address:

```bash
curl --fail http://127.0.0.1:7733/about
curl --fail http://127.0.0.1:7733/openapi.json
curl --fail -X POST http://127.0.0.1:7733/api/v1/catalog.list \
  -H 'Content-Type: application/json' \
  -d '{"kind":"skill","limit":20}'
```

The SDK uses those same public operations. Its installation guide describes the checked private package flow. It is not a public npm release.

## Connect an agent

Generate connection settings for your client:

```bash
bun run titan client-config codex http://127.0.0.1:7733
bun run titan client-config claude http://127.0.0.1:7733
bun run titan client-config antigravity http://127.0.0.1:7733
bun run titan client-config opencode http://127.0.0.1:7733
```

Use the returned settings in that client's configuration. Restart the client if it requires a restart. Ask it to call `about` to find the dashboard. Then call `capabilities_list` to inspect current tools and access.

Use `skills_list` to find built-in skills and `skills_read` to read one. No separate skill service is required.

## Edit and inspect work

Open a catalog area in the dashboard. Create a draft or select an existing item. Read its current version before making a change.

```mermaid
flowchart LR
  Open[Open an item] --> Edit[Edit its fields]
  Edit --> Preview[Inspect the preview]
  Preview --> Save[Save with the current version]
  Save --> Check{Version still current?}
  Check -->|Yes| Stored[Store a new version]
  Check -->|No| Reload[Read the latest version]
  Reload --> Edit
```

The server rejects stale writes. A request key identifies one intended change. Reuse that key when you retry the same change.

Use Documentation in the dashboard for the generated guides. Their examples and screenshots come from test runs. Preview guides stay marked as previews until the full document checks pass.

## Find the full guides

Start Titan before opening these local URLs. Replace the host and port if you changed them.

| Guide                              | Local URL                                                                                      |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| All documentation                  | [Browse guides](http://127.0.0.1:7733/dashboard?view=docs)                                     |
| Private catalog items              | [Share selected versions](http://127.0.0.1:7733/dashboard?view=docs&doc=private-catalog-items) |
| Capability discovery               | [Find current tools](http://127.0.0.1:7733/dashboard?view=docs&doc=capability-discovery)       |
| Installation and startup           | [Start Titan](http://127.0.0.1:7733/dashboard?view=docs&doc=about-and-startup)                 |
| Dashboard authoring                | [Create and edit items](http://127.0.0.1:7733/dashboard?view=docs&doc=dashboard-catalog)       |
| Client installation and Titan mode | [Connect a harness](http://127.0.0.1:7733/dashboard?view=docs&doc=harness-titan-mode)          |
| Saved workflow tasks               | [Claim and report work](http://127.0.0.1:7733/dashboard?view=docs&doc=workflow-runs)           |
| Installed documentation            | [Read packaged guides](http://127.0.0.1:7733/dashboard?view=docs&doc=installed-documentation)  |
| Scripts and message templates      | [Write scripts and templates](http://127.0.0.1:7733/dashboard?view=docs&doc=native-authoring)  |
| SDK installation                   | [Use the private SDK](http://127.0.0.1:7733/dashboard?view=docs&doc=installed-sdk-consumer)    |
| Settings                           | [Change settings](http://127.0.0.1:7733/dashboard?view=docs&doc=workspace-settings)            |
| API reference                      | [Read OpenAPI](http://127.0.0.1:7733/openapi.json)                                             |

Read [feature switches, API versions, and retries](http://127.0.0.1:7733/dashboard?view=docs&doc=service-controls) for the checked controls and remaining recovery work.

A guide can report that its checks are stale or incomplete. That state does not establish a working feature. About and Doctor help inspect startup and connection failures. Checked backup, restore, rollback, and complete update controls are still missing. Do not treat the current preview as a complete recovery system.

## Keep this product page current

Author this page in `documentation/inputs/project-readme.md`. Edit package guide inputs in the same folder. Stage those changes, then refresh the root and package pages:

```bash
bun run docs:hydrate
```

The command runs the README and package guide end-to-end scenarios. It checks the running server, API, MCP, SDK, browser layout, and diagrams. Failed checks restore the previous README pages. Unstaged edits to protected inputs or generated pages stop automatic refresh.

The pre-commit hook refreshes the pages and stages the checked README outputs before checking the staged snapshot. Documentation-only commits also run README end-to-end checks. Keep the prepared test database available. Run `bun run test:prepare` before these checks when the test database is not ready.

Generated dashboard guides keep their source and test records. Full document checks still control publication. The runtime cannot yet author and publish product documentation through MCP and the dashboard; that capability remains required work.

## Development and checks

Read `DEV_RULES.md` before changing code. Use local checks. Do not enable GitHub Actions.

```bash
bun run typecheck
bun run lint
bun run test:prepare
bun run test
bun run check:release
```

The test command checks coverage after running tests. Passing tests alone do not prove full coverage or complete delivery. The release check rejects unfinished acceptance work.

Use `bun run check:staged` after staging the intended files. Keep hooks enabled. Current release failures are recorded in `openspec/changes/pivot-to-shared-swarm-service-v2/research/delivery-repair-2026-12-04.md`.

## Earlier versions

Titan began in September 2025. Companion followed in March 2026. Titan Nano is the third generation of that work.

The [earlier self-development record](https://github.com/thecharge/titan-nano/blob/61ad7621/docs/examples/self-development/README.md) retains a real Codex run. It includes independent reviews, scripts, and manual recovery. It describes the earlier runtime.

The [earlier delivery record](https://github.com/thecharge/titan-nano/blob/61ad7621/openspec/changes/archive/2026-11-16-repair-harness-delivery/evidence.md) records its checks and limits. Those results do not prove v2 delivery.

## Help and license

Use [GitHub Issues](https://github.com/thecharge/titan-nano/issues) to report bugs or propose changes. Read `CONTRIBUTING.md` and `SECURITY.md` before sending a report.

Titan uses the Apache-2.0 license. See `LICENSE`, `NOTICE`, and `THIRD_PARTY_NOTICES` for the license, attribution, and dependency terms.

This page is generated from `documentation/inputs/project-readme.md`. Its test record stays with the generated preview.
