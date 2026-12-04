# Independent extensions and initial integrations

## Decision and scope

Titan gains stable extension contracts and independently versioned packages in this same change. A team can add or update a compatible plugin without rebuilding Titan or repeating whole-product qualification. Extension conformance checks the package, its boundary, and affected dependencies. A changed core or shared contract still receives its applicable checks.

This is an architecture decision, not a measured runtime result. The user selected TypeScript for the entire owned stack, including extension workers and provider adapters. All earlier product scope remains mandatory. Repository-owned adapters retain Titan engineering rules. Third-party authors use the public extension contract rather than copying Titan internal implementation rules.

## Small initial provider set

Select four adapters across three families. This is the smallest proposed set that covers every named provider and the following different deployment needs. It is not a claim that four is a universal optimum.

| Package    | Complete initial journey                                                                               | Distinct requirement exercised                                        |
| ---------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- |
| GitHub     | Issue to native demand, planned turns, reviewed candidate, and authorized issue or pull-request update | App installation grants and code-host events                          |
| GitLab     | Issue or merge request to native demand and evidence, with authorized updates                          | Hosted and self-managed instances with declared version compatibility |
| Jira Cloud | Issue to linked native work, priority, comment, and permitted status update                            | External project workflows, OAuth consent, and subscription renewal   |
| Slack      | Thread to scoped request, attributed response, status, and workflow link                               | Local outbound connection and hosted HTTP events                      |

A GitHub-only adapter omits external project workflows and chat interaction. GitHub, Jira, and Slack omit the named self-managed code-host case. The four selected packages reuse one HTTP, credential, queue, and evidence foundation. Provider-specific authentication and event semantics remain explicit.

Do not add another integration platform or require four vendor frameworks. Prefer shared transport and small provider adapters. A vendor SDK remains an option when its protocol behavior justifies its dependencies. Extra providers can use the same contract later without changing core qualification.

## Current primary research

The following official documents were checked on 2026-12-03. They establish provider constraints, not evidence that Titan already satisfies them.

### GitHub

GitHub Apps offer repository installation boundaries, fine-grained permissions, and short-lived tokens. Choose App installation access for the bundled adapter. The provider also distinguishes Apps from Actions; this integration does not need Actions. See [GitHub App guidance](https://docs.github.com/en/apps/creating-github-apps/about-creating-github-apps/deciding-when-to-build-a-github-app).

GitHub recommends verified webhook secrets, asynchronous processing, delivery identifiers, and recovery of missed deliveries. Redelivery retains the original delivery identifier, so deduplication must preserve that relationship. See [webhook best practices](https://docs.github.com/en/webhooks/using-webhooks/best-practices-for-using-webhooks).

### GitLab

GitLab documents hosted and self-managed webhooks. Current documentation recommends signed payloads for new webhooks rather than the older plain header token. Signing and delivery headers depend on the declared server version. Test the actual selected versions and reject unsupported verification modes. See [GitLab webhooks](https://docs.gitlab.com/user/project/integrations/webhooks/).

Authentication choices and token availability differ by deployment and subscription. Declare tested OAuth or scoped token modes; do not assume project tokens exist on every hosted plan. See [REST authentication](https://docs.gitlab.com/api/rest/authentication/).

### Jira Cloud

Use the provider's recommended OAuth authorization flow for the distributed adapter. Distribution needs an application and consent design that follows the provider's current rules. Do not instruct every customer to create an individual application as a substitute for that design. Personal scripts are a separate case. See [OAuth application rules](https://developer.atlassian.com/cloud/jira/software/oauth-2-3lo-apps/).

Dynamic webhooks expire and require renewal. The API also documents restrictions for non-public applications. Include expiry, renewal failures, owner restrictions, and reconnect in acceptance. See [webhook API](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-webhooks/).

OAuth webhook bearer authentication differs from signed administrator webhooks. Verify the mode actually registered, not a generic assumed signature. See [webhook authentication](https://developer.atlassian.com/cloud/jira/platform/webhooks/).

Jira Data Center needs its own declared adapter contract and qualification. Selecting Jira Cloud does not imply compatibility with another Jira product.

### Slack

Socket Mode receives events without a public inbound HTTP endpoint, which fits private local use. It requires reconnect behavior and is not currently eligible for public Marketplace listing. Hosted HTTP delivery remains a separate tested path. See [Socket Mode](https://docs.slack.dev/apis/events-api/using-socket-mode/).

Hosted requests use signing secrets and raw-body verification. Verify replay conditions and installation identity before trusted queue admission. See [request verification](https://docs.slack.dev/authentication/verifying-requests-from-slack/). Rate limits are method-specific, so retries use declared provider behavior rather than a universal fixed delay. See [rate limits](https://docs.slack.dev/apis/web-api/rate-limits/).

## Repository sources inspected

The existing [Titan MCP server](https://github.com/thecharge/titan-nano/blob/61ad7621/packages/server/src/mcp.ts) registers request, knowledge, and run tools. The sibling scratch-pad `apps/api/src/registry.ts` creates a capability registry and registers operations through it. These inspected patterns favor one shared operation registry. They do not establish an existing public plugin contract or independent-update implementation.

## Extension architecture

Use two contribution forms:

- Declarative packages add checked skills, personas, workflows, knowledge inputs, and dashboard forms through existing catalogs.
- API adapters, scripts, and external MCP servers use checked component contracts inside the same Titan server. Add no worker service or container.

The current owner contract requires one Titan server and one PostgreSQL database. The earlier separate-worker design was rejected. Checked execution boundaries must preserve that deployment limit. No comparative performance result is claimed.

A manifest defines identity, owner, namespace, artifact digest, contract and core compatibility, dependencies, operations, events, settings, grants, state, and health. Publish schemas for discovery, invocation, cancellation, events, and errors. Include bounded async work and cursor recovery. Resolve missing dependencies, cycles, and namespace collisions before activation.

Titan remains the only user-facing MCP. Plugin operations enter its normal grants and registry pipeline. Dynamic SDK discovery and generated dashboard controls let installed clients use new operations without a rebuild. A plugin cannot add unchecked browser code or mint a passing Titan verdict.

The execution boundary receives only approved credentials, state access, destinations, and invocation authority. Core database ownership and host sockets remain unavailable. Dedicated restricted PostgreSQL storage or approved state operations preserve the no-SQLite rule. Imported evidence retains provider, source revision, event, and plugin provenance. It enters existing ingestion and arbitration gates.

## Independent qualification and update rules

The conformance kit binds tests to exact artifacts, contracts, grants, and affected consumers. It checks schemas, compatibility, permissions, isolation, durable events, failure recovery, dashboard controls, installed clients, and upgrades. Private extension authors do not rerun unrelated core proofs or every Titan host scenario. Changed shared contracts cannot masquerade as plugin-only changes.

Each package has its own update source and explicit automatic-update policy. Stage, verify, test, preview, drain affected work, migrate compatible plugin state, activate, and check health. Keep current turn revisions pinned or expose their migration. Permission increases need approval. Failed staging leaves the prior working revision active. Removal retains readable evidence and blocks dependent work.

Model core activation, revocation, drain, stale callbacks, and single outcome commit. These boundary models do not prove arbitrary third-party code correct. Conformance status does not mean complete Titan compliance or certified provider accuracy.

## Examples and delivery evidence

Ship an editable declarative package, an isolated adapter starter, and the complete four provider examples. Each includes its manifest, schemas, scoped configuration, fixtures, and generated guide. A clean user follows the guide to package, privately install, configure, test, update, roll back, and remove it without core edits.

Provider acceptance covers valid requests, rejected scopes, bad authenticity, expiry, replay, restart, reconnect, conflicting updates, and uncertain writes. Include the native persona and independent falsification flow, installed SDK, MCP, browser controls, and OpenTelemetry. Test providers cannot grant Titan authority through issue text or chat content.

The user requires mocked provider servers and services, checked against provider documentation and SDKs. Live accounts and sandboxes are not delivery prerequisites. Pin source versions, schemas, and SDK contracts. Run installed SDK clients through the complete isolated transport journey. Reject schema drift and unexpected external connections. Reports describe verified mocked contracts and label live use as untested. Public listing and application approval remain outside this delivery. No external messages, provider mutations, publication, or deployment occur during this planning revision.

## Verification record

At this extension revision, the change contained 25 capabilities, 140 requirements, 281 scenarios, and 167 pending implementation tasks. This revision added nine requirements, eighteen scenarios, and twelve tasks. Every earlier requirement and scenario name remains present. Every scenario has one pending acceptance entry with a valid task owner.

Observed checks:

- Strict OpenSpec validation passed.
- The specification checker checked 81 files with zero findings and no structural errors.
- The documentation checker checked 99 files with zero findings.
- The separate plain-language check checked three files with zero findings.
- Spelling checked 39 files with zero issues after replacing rejected words with plain phrases.
- Markdown links, heading targets, formatting, and tracked whitespace checks passed.
- All 40 files in this change passed the trailing-whitespace audit.
- The Git index and unrelated tracked changes match the baseline taken before this revision.

A manual read checked qualification boundaries, provider selection, update behavior, authority, and delivery limits. These checks do not certify complete ISO or Simplified Technical English compliance. No runtime tests ran because this revision changes planning documents only. Plugin implementation, generated user examples, live-provider qualification, and actual host acceptance remain pending. The local stack is unchanged.

## Component scope correction

Components include scripts, API adapters, and external MCP servers. Titan must route their permitted operations through its own API, MCP, SDK, and streams. Each type needs usable configuration pages, complete client tests, and generated guides. Draft authoring alone does not deliver this integration layer.

The [MCP security guide](https://github.com/modelcontextprotocol/modelcontextprotocol/blob/main/docs/docs/2026-07-28/tutorials/security/security_best_practices.mdx) requires client consent controls for proxies and rejects token forwarding. The [TypeScript SDK guide](https://ts.sdk.modelcontextprotocol.io/server) documents HTTP and standard input and output transports. Check protocol compatibility against the pinned installed SDK before implementation. Reading newer documentation does not upgrade the installed SDK or qualify a connection.
