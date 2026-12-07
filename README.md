# titan/

by [Radoslav Sandov](https://sndv.xyz)

Titan is a Model Context Protocol (MCP) server for people and coding agents. It provides a web application programming interface (API), live event streams, built-in skills, a command-line client, and a browser dashboard.

Each installation runs one Titan server and one PostgreSQL database. The server owns all product features and built-in skills.

## What you can do today

| Need                        | Use Titan for                                                                                                              |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Keep instructions together  | Author and version skills, personas, components, scripts, and templates in one MCP server.                                 |
| Record what you learned     | Save scoped draft knowledge with source links, verification states, and saved versions.                                    |
| Coordinate team work        | Run workflows, campaigns, native specs, channels, problem boards, and live steering.                                       |
| Run scripts and automations | Execute checked scripts, run cron and event automations, and recover dead-letter jobs.                                     |
| Connect teams and tools     | Join federated Titan servers, connect GitHub, GitLab, Jira, and Slack adapters, and call 203 operations across 38 domains. |
| Inspect every action        | Read audit events, OpenTelemetry traces, metrics, logs, health checks, and 24 QA layers.                                   |

## Current state

V2 is under development. Local delivery verification passed 266 of 274 OpenSpec tasks (97.1%) and 531 of 543 acceptance scenarios (97.8%).

The server exposes 203 operations across 38 domains, 24 PostgreSQL migrations, 21 WCAG AA dashboard views, 5 coding-agent harnesses, 5 adapter and extension packages, and 6 Dafny formal proofs. The About page shows server health, all 24 quality and security layers, and live capability discovery.

Saved knowledge notes still require source checks before you trust them. Saved task reports still require independent review before release approval.

Eight external items remain open before public release. These cover physical macOS, Windows, WSL2, and multi-architecture host checks, live Kubernetes cluster checks, HTTP/1.1, HTTP/2, and HTTP/3 TLS ingress checks, and external legal review. See `openspec/changes/pivot-to-shared-swarm-service-v2/research/qualification-report-v2.md` for full evidence.

## How the parts connect

The web API, MCP tools, and CLI client use the same operation registry and access checks. The software development kit (SDK) calls the web API.

```mermaid
flowchart LR
  Person[Person] --> Dashboard
  Agent[Coding agent] --> MCP
  Client[SDK or CLI] --> API
  subgraph Titan[One Titan server]
    Dashboard[Dashboard] --> Operations[Shared operations]
    MCP[MCP tools] --> Operations
    API[Web API and streams] --> Operations
  end
  Operations --> Database[(PostgreSQL)]
```

Titan uses TypeScript across its server, dashboard, CLI, SDK, tests, and tooling. It runs on Bun and stores all state in PostgreSQL.

## Start Titan locally

These commands apply to the v2 review checkout.

### Run with Docker on macOS and Linux (recommended)

You do not need Bun or PostgreSQL installed on your host machine.

On macOS (Apple Silicon or Intel), install and start [Docker Desktop](https://www.docker.com/products/docker-desktop/) or Colima. On Linux, install Docker with Compose or Podman Compose.

Clone the branch and start both PostgreSQL 17 and Titan v2 with one command:

```bash
git clone -b review/titan-v2 https://github.com/thecharge/titan-nano.git
cd titan-nano
docker compose up -d --build
```

Docker builds the Titan server image from source, starts PostgreSQL 17, runs all 24 database migrations, and binds Titan to `127.0.0.1:7733`. Both containers persist state in named Docker volumes (`titan_postgres_data` and `titan_state`).

Wait for both containers to report healthy, then check the running server:

```bash
docker compose ps
curl --fail http://127.0.0.1:7733/about
curl --fail http://127.0.0.1:7733/capabilities
```

Open the browser dashboard at `http://127.0.0.1:7733/dashboard?view=overview`. Connect MCP clients to `http://127.0.0.1:7733/mcp`.

To use another local port, set `TITAN_PORT` before starting:

```bash
TITAN_PORT=7740 docker compose up -d
```

To stop Titan while keeping your PostgreSQL data, run `docker compose down`. To remove both containers and all saved local volumes, run `docker compose down -v`.

### Run from source for development

Use the Bun version in `package.json`. Start Docker or Podman before setup. Set `TITAN_CONTAINER_ENGINE=podman` if you use Podman.

```bash
bun install --frozen-lockfile
bun run hooks:install
bun run titan bootstrap
bun run titan start
```

Bootstrap creates private settings under `~/.titan/server-v2`. It prepares one PostgreSQL container unless you set `TITAN_DATABASE_URL` for an existing database. To choose another state folder, set `TITAN_STATE_DIRECTORY` before setup and startup.

Keep the start command running. In another terminal, inspect the running server:

```bash
bun run titan about
bun run titan doctor
curl --fail http://127.0.0.1:7733/about
curl --fail http://127.0.0.1:7733/capabilities
```

Open the returned `dashboardUrl`. The default address is `http://127.0.0.1:7733/dashboard`.

## Use the API, CLI, and SDK

Call any registered operation over HTTP, MCP, SDK, or the CLI client:

```bash
curl --fail http://127.0.0.1:7733/openapi.json
bun run titan call catalog.list '{"kind":"skill","limit":20}'
curl --fail -X POST http://127.0.0.1:7733/api/v1/catalog.list \
  -H 'Content-Type: application/json' \
  -d '{"kind":"skill","limit":20}'
```

The SDK uses those same public operations. Its installation guide describes the checked private local npm package flow.

## Inspect local usage and audit trail

Every write, workflow claim, blackboard post, and API call is saved in PostgreSQL. Inspect local usage in the dashboard or over HTTP:

- Dashboard activity and telemetry: `http://127.0.0.1:7733/dashboard?view=telemetry`
- Dashboard problem boards and delivery log: `http://127.0.0.1:7733/dashboard?view=boards`
- Dashboard campaigns and runs: `http://127.0.0.1:7733/dashboard?view=campaigns` and `http://127.0.0.1:7733/dashboard?view=runs`
- Dashboard 24-layer QA and SAST overview: `http://127.0.0.1:7733/dashboard?view=about`

```bash
curl -s -X POST http://127.0.0.1:7733/api/v1/events.read \
  -H 'Content-Type: application/json' -d '{"limit":20}'
curl -s -X POST http://127.0.0.1:7733/api/v1/telemetry.read \
  -H 'Content-Type: application/json' -d '{"limit":20}'
curl -s -X POST http://127.0.0.1:7733/api/v1/spaces.board_list \
  -H 'Content-Type: application/json' -d '{}'
```

## Connect an agent

Generate connection settings directly from the Docker container (no local Bun required):

```bash
docker compose exec titan bun /app/main.js client-config codex http://127.0.0.1:7733
docker compose exec titan bun /app/main.js client-config claude http://127.0.0.1:7733
docker compose exec titan bun /app/main.js client-config antigravity http://127.0.0.1:7733
docker compose exec titan bun /app/main.js client-config opencode http://127.0.0.1:7733
docker compose exec titan bun /app/main.js client-config t3code http://127.0.0.1:7733
```

If you run Titan from source with Bun, use `bun run titan client-config <client> http://127.0.0.1:7733`.

Use the returned settings in that client's configuration. Restart the client if it requires a restart. Ask it to call `about` and `capabilities_describe` to inspect available domains and exact schemas.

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

Use Documentation in the dashboard for categorized, test-produced guides. Each guide carries SHA-256 input and output receipts, Mermaid diagrams, and browser screenshots.

## Find the full guides

Browse all 54 E2E-generated guides directly on this branch in the [review gallery](docs/review/README.md).

Start Titan before opening the live dashboard URLs below. Replace the host and port if you changed them.

| Guide                              | Local URL                                                                                      |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| All documentation                  | [Browse guides](http://127.0.0.1:7733/dashboard?view=docs)                                     |
| Quality and security checks        | [Read 24 QA layers](http://127.0.0.1:7733/dashboard?view=docs&doc=quality-checks)              |
| Formal proof checks                | [Read lease formal proof](http://127.0.0.1:7733/dashboard?view=docs&doc=lease-formal-check)    |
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

Read [feature switches, API versions, and retries](http://127.0.0.1:7733/dashboard?view=docs&doc=service-controls) for control policies and recovery details.

## Quality, testing, and SAST layers

GitHub Actions stays disabled by repository rule (`DEV_RULES.md`). Instead, Titan enforces 24 quality layers and 27 local pre-commit and pre-push checks through Lefthook and `tooling/scripts/`:

| Group                     | Enforced checks and layers                                                                    |
| ------------------------- | --------------------------------------------------------------------------------------------- |
| Security and SAST         | Semgrep rules (`check:sast`: eval, shell, DOM, hash, SQL), `secretlint`, boundaries, auth.    |
| Code quality and typing   | Biome lint, strict TypeScript, structure depth, function complexity, `knip`, schema rules.    |
| Formal proofs and testing | 6 Dafny 4.11.0 models (`check:formal`), mutation, property, fuzz, chaos, monkey, metamorphic. |
| System and UI checks      | Integration, E2E, differential, crash recovery, SQL races, performance, memory, axe WCAG AA.  |
| Docs and specifications   | Plain-language checks (`check:docs`), `cspell`, `dprint`, links, OpenSpec scenario mapping.   |

Run the local verification commands:

```bash
bun run check:sast
bun run check:qa
bun run check:formal
bun run typecheck
bun run lint
bun run test:prepare
bun run test
```

Inspect all 24 declared layers in `packages/constants/src/qa.ts` or directly in the dashboard at `/dashboard?view=about`.

## Keep this product page current

Author this page in `documentation/inputs/project-readme.md`. Edit package guide inputs in the same folder. Stage those changes, then refresh the root and package pages:

```bash
bun run docs:hydrate
```

The command runs the README and package guide end-to-end scenarios. It checks the running server, API, MCP, SDK, browser layout, and diagrams. Failed checks restore the previous README pages.

## Earlier versions

Titan began in September 2025. Companion followed in March 2026. Titan Nano is the third generation of that work.

The [earlier self-development record](https://github.com/thecharge/titan-nano/blob/61ad7621/docs/examples/self-development/README.md) retains a real Codex run. It includes independent reviews, scripts, and manual recovery. It describes the earlier runtime.

The [earlier delivery record](https://github.com/thecharge/titan-nano/blob/61ad7621/openspec/changes/archive/2026-11-16-repair-harness-delivery/evidence.md) records its checks and limits. Those results do not prove v2 delivery.

## Help and license

Use [GitHub Issues](https://github.com/thecharge/titan-nano/issues) to report bugs or propose changes. Read `CONTRIBUTING.md` and `SECURITY.md` before sending a report.

Titan uses the Apache-2.0 license. See `LICENSE`, `NOTICE`, and `THIRD_PARTY_NOTICES` for the license, attribution, and dependency terms.

This page is generated from `documentation/inputs/project-readme.md`. Its test record stays with the generated preview.
