# Titan v2 review gallery and E2E guides

This folder holds all 48 verified guides (3 product walkthroughs and 45 E2E-staged guides) and 53 browser screenshots from the Titan v2 review branch. Every guide keeps its test results and SHA-256 input provenance. Every image and Mermaid diagram renders directly on GitHub.

## Product walkthrough guides

| Guide                                                           | What it proves                                                                                                         | File                                                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Composable workflows (5 APIs, 3 MCPs, script, template)         | Live DAG chaining 5 HTTP APIs, 3 JSON-RPC 2.0 MCP servers, Bun script execution, and template rendering                | [composable-workflows.md](./composable-workflows.md)             |
| Automations, schedules, triggers, and recovery                  | Interactive cron and interval schedules, live local and UTC previews, mocked email triggers, emulation, and DLQ replay | [automations-and-schedules.md](./automations-and-schedules.md)   |
| Multiplayer coordination, provider adapters, and MCP federation | Challenged runs, problem board posting, GitHub/GitLab/Jira/Slack adapters, executors, orgs, and federated Titan nodes  | [multiplayer-and-federation.md](./multiplayer-and-federation.md) |

## Live UX, composable workflow, automation, federation, and 24-layer QA screenshots

### Overview and architecture diagram (with upper-left version badge)

![Live Overview architecture diagram](./images/live-overview-1440.png)

### Composable workflow DAG (5 APIs, 3 MCP servers, script, and template)

![Workflow DAG chaining 5 APIs, 3 MCP servers, a script, and a template](./images/live-workflow-chain-1440.png)

![Executed workflow run showing chained outputs](./images/live-workflow-chain-run-1440.png)

### Interactive Automations, Schedules, Previews, Signals, and Emulation

![Interactive Automations and Schedules controls with live upcoming preview](./images/live-automations-1440.png)

### Interactive Provider Adapters and Organizations + MCP Federation

![Interactive Provider Adapters registration and revocation view](./images/live-adapters-1440.png)

![Interactive Organizations and MCP Federation nodes and shared graph view](./images/live-orgs-federation-1440.png)

### Grouped 20-view dashboard sidebar

![Grouped dashboard sidebar and Skills view](./images/polished-catalog-sidebar.png)

### Quality, testing, and SAST layers (24 layers on About Titan)

![Quality, testing, and SAST 24-layer card grid](./images/polished-about-qa-grid.png)

### Categorized documentation portal

![Categorized documentation portal with active guide highlight](./images/polished-docs-grouped.png)

### Live dogfood problem board at revision 14

![Live dogfood problem board with Wave 2 to 14 entries](./images/polished-boards-v14.png)

### Mobile view (390px) and dark mode mobile

![Mobile problem boards view above the fold](./images/polished-mobile.png)

![Dark mode mobile knowledge editor](./images/dashboard-dark-mobile.png)

### Rendered Mermaid workflow and script syntax highlighting

![Mermaid workflow flowchart preview](./images/dashboard-workflow.png)

![Syntax highlighted script preview](./images/authoring-script-1440.png)

![Workflow runs audit log and claim controls](./images/workflow-runs.png)

## All 45 E2E-generated guides

### Getting started and clients

| Guide                              | File                                                             |
| ---------------------------------- | ---------------------------------------------------------------- |
| Project overview                   | [project-readme.md](./project-readme.md)                         |
| Start Titan and find its dashboard | [about-and-startup.md](./about-and-startup.md)                   |
| Install Titan                      | [single-server-installation.md](./single-server-installation.md) |
| Pack a preview                     | [single-server-preview.md](./single-server-preview.md)           |
| Build Titan                        | [local-server-build.md](./local-server-build.md)                 |
| Use containers                     | [local-container-commands.md](./local-container-commands.md)     |
| Run local commands                 | [local-catalog-command.md](./local-catalog-command.md)           |
| Use Titan mode in a harness        | [harness-titan-mode.md](./harness-titan-mode.md)                 |
| Use Codex                          | [native-client-codex.md](./native-client-codex.md)               |
| Use Claude Code                    | [native-client-claude.md](./native-client-claude.md)             |
| Use Antigravity                    | [native-client-antigravity.md](./native-client-antigravity.md)   |
| Use the SDK                        | [installed-sdk-consumer.md](./installed-sdk-consumer.md)         |

### Dashboard, spaces, and workflows

| Guide                                            | File                                                       |
| ------------------------------------------------ | ---------------------------------------------------------- |
| Use the dashboard                                | [dashboard-catalog.md](./dashboard-catalog.md)             |
| Editing and live changes                         | [dashboard-interactions.md](./dashboard-interactions.md)   |
| Keyboard and accessibility                       | [dashboard-accessibility.md](./dashboard-accessibility.md) |
| Dashboard editing performance                    | [dashboard-performance.md](./dashboard-performance.md)     |
| Write scripts and message templates              | [native-authoring.md](./native-authoring.md)               |
| Configure scripts, API adapters, and MCP servers | [component-authoring.md](./component-authoring.md)         |
| Private items and exact copies                   | [private-catalog-items.md](./private-catalog-items.md)     |
| Run workflows with connected harnesses           | [workflow-runs.md](./workflow-runs.md)                     |
| Project spaces                                   | [project-spaces.md](./project-spaces.md)                   |
| People and access                                | [people-and-access.md](./people-and-access.md)             |
| Account sign-in                                  | [account-sign-in.md](./account-sign-in.md)                 |
| Change workspace settings                        | [workspace-settings.md](./workspace-settings.md)           |

### Security, QA layers, and proofs

| Guide                                         | File                                                       |
| --------------------------------------------- | ---------------------------------------------------------- |
| Quality and security checks (24 layers)       | [quality-checks.md](./quality-checks.md)                   |
| Check the lease rule                          | [lease-formal-check.md](./lease-formal-check.md)           |
| Check dashboard tests                         | [dashboard-mutations.md](./dashboard-mutations.md)         |
| Check dependency licenses                     | [dependency-licenses.md](./dependency-licenses.md)         |
| Discover capabilities and check harness hooks | [capability-discovery.md](./capability-discovery.md)       |
| Feature switches and API versions             | [service-controls.md](./service-controls.md)               |
| Read saved events                             | [catalog-event-replay.md](./catalog-event-replay.md)       |
| Read installed guides                         | [installed-documentation.md](./installed-documentation.md) |
| Report a problem or request a feature         | [report-a-problem.md](./report-a-problem.md)               |

### Workspace packages

| Guide               | File                                             |
| ------------------- | ------------------------------------------------ |
| Package: server-app | [package-server-app.md](./package-server-app.md) |
| Package: types      | [package-types.md](./package-types.md)           |
| Package: constants  | [package-constants.md](./package-constants.md)   |
| Package: config     | [package-config.md](./package-config.md)         |
| Package: streams    | [package-streams.md](./package-streams.md)       |
| Package: storage    | [package-storage.md](./package-storage.md)       |
| Package: messages   | [package-messages.md](./package-messages.md)     |
| Package: sdk        | [package-sdk.md](./package-sdk.md)               |
| Package: catalog    | [package-catalog.md](./package-catalog.md)       |
| Package: telemetry  | [package-telemetry.md](./package-telemetry.md)   |
| Package: server     | [package-server.md](./package-server.md)         |
| Package: testing    | [package-testing.md](./package-testing.md)       |
