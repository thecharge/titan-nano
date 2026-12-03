# Source inventory review

## Delivery state

The v2 product is not delivered. The reference inventory task is complete. The other 189 tasks remain open. The change has 26 capabilities, 155 requirements, and 321 scenarios. These counts come from the specification checker and the source inventory. The user selected TypeScript for the whole owned stack. This is a scope decision, not a completed fitness assessment.

Reader: a developer reviewing the full reference scope. Purpose: reproduce the inventory and find work that still needs implementation and evidence. This report is authored research. It is not a generated product guide.

## Source boundaries

Work uses the isolated `delivery/titan-v2` branch in `<local-worktree>`. Its base is `44d50668b557da3e67ae9033ff084cba2e8a0436`. The original checkout retains its pending changes and staged work. No original runtime file, database, or running stack was changed by this work.

The scratch-pad source is commit `8526a1950e94f33589ec86aa51626cd666b41a8d`. The original Titan source is commit `61ad76216988e87c71e43144ba30a64529c0be06` with its existing local changes. The private inventory records tracked working-file digests, Git status, and both working and staged differences. It hashes symbolic-link targets without reading through those links. It does not capture untracked file contents or prove that reference behavior works.

## Recorded scope

The [public inventory summary](reference-inventory.json) contains measured counts. Detailed source records remain local.

| Source item                       |  Count | Evidence state                                    |
| --------------------------------- | -----: | ------------------------------------------------- |
| Tracked scratch-pad files         | 11,490 | Digests recorded                                  |
| Reference workspaces              |     44 | Proposed task owners; implementation pending      |
| Declared capability identifiers   |     34 | Declarations recorded; runtime discovery untested |
| Registered engineering rules      |     51 | Source names recorded; v2 enforcement pending     |
| Main specification files          |     30 | 214 requirements and 417 scenarios recorded       |
| Active change specification files |     25 | 78 requirements and 335 scenarios recorded        |
| Archived specification files      |     36 | 223 requirements and 440 scenarios recorded       |
| Tracked original Titan files      |  2,811 | Digests recorded                                  |
| Titan v2 scenarios                |    321 | Each has one existing acceptance-map owner        |

Historical specifications repeat some current requirements. Their counts are not counts of unique product capabilities. Proposed owners identify implementation work. They do not represent passing tests or accepted reference replacements.

The private inventory contains 2,329 traceability rows. Each row names its source, acceptance condition, owning implementation contracts, planned test, documentation owner, and evidence state. The private records retain the source requirements and scenarios. Every implementation and test state remains pending. Completing the inventory does not qualify those behaviors.

The owner review covers all recorded packages, specifications, operation identifiers, engineering rules, and Titan rule-table entries. It also covers every calibrated requirement and scenario. Storage, identity, orchestration, providers, and documentation retain the user-required replacements. Historical requirements remain visible instead of disappearing when their original implementation is replaced.

## Scope repairs

The task list used broad reference-parity language without explicit tasks for some retained layers. The same change now records six additional obligations:

- Product, service, plan, and feature catalogs with selective dependency plans.
- Personal and company onboarding, invitations, enrollment, delegation, and owner transfer.
- Free and manual billing, provider events, usage, entitlements, and scheduled changes.
- Archive, export, hold, purge, and protected recovery without restoring deleted records.
- Retained hosted fabric contracts, private database transport, controller readiness, and recovery profiles.
- Shared locale catalogs, formatting, preferences, fallback, and usable localized layouts.

All original tasks, requirement names, and scenario names remain present. Reference SQLite requirements map to PostgreSQL behavior and recovery checks. They do not authorize a SQLite dependency in v2. Reference authentication maps to the agreed optional local and mandatory distributed identity rules. The backend comparison must include these reference layers and their full worker costs.

## Provider acceptance correction

The user requires mocked provider servers and services based on provider documentation and SDKs. Live accounts, sandboxes, credentials, approvals, and marketplace distribution are not delivery prerequisites. The specification now requires installed SDK clients, real transport to isolated mocks, and contract checks. Schema drift and unexpected external connections fail the journey. The report must label live provider use as untested.

The provider mocks still need implementation. No provider SDK journey passed during this source review. Actual operating-system acceptance remains a separate evidence question. A mocked provider does not establish Mac or Windows compatibility.

The source references include GitHub's [OpenAPI description](https://docs.github.com/en/rest/about-the-rest-api/about-the-openapi-description-for-the-rest-api). It provides versioned contracts for fixture checks. GitLab documents [webhook verification and delivery](https://docs.gitlab.com/user/project/integrations/webhooks/). Jira documents [OAuth access](https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/) and [webhook management](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-webhooks/). Slack documents [request verification](https://docs.slack.dev/authentication/verifying-requests-from-slack/), [Socket Mode](https://docs.slack.dev/apis/events-api/using-socket-mode/), and its [Python SDK](https://docs.slack.dev/tools/python-slack-sdk/). Implementation must pin the selected source and SDK versions before claiming contract acceptance.

## Reproduce the checks

These commands require authorized local reference checkouts. They write the detailed inventory into ignored local records. The public summary cannot replace that inventory. The inventory takes the reference and original Titan paths as explicit research inputs. The product must not require either sibling checkout at runtime.

```bash
python3 -I openspec/changes/pivot-to-shared-swarm-service-v2/research/probes/reference-inventory.py --reference ../scratch-pad --titan ../titan-nano --output .titan-delivery/private-review/reference-inventory.json --require-mapped
python3 -I openspec/changes/pivot-to-shared-swarm-service-v2/research/probes/reference-inventory.py --reference ../scratch-pad --titan ../titan-nano --output .titan-delivery/private-review/reference-inventory.json --require-mapped --check
python3 -I openspec/changes/pivot-to-shared-swarm-service-v2/research/probes/reference-counterexamples.py --reference ../scratch-pad --titan ../titan-nano --inventory .titan-delivery/private-review/reference-inventory.json --output openspec/changes/pivot-to-shared-swarm-service-v2/research/reference-counterexamples.json
bun tooling/scripts/check-specs.ts
openspec validate pivot-to-shared-swarm-service-v2 --strict
```

The [counterexample report](reference-counterexamples.json) records 12 expected outcomes. Two unchanged snapshots must pass. Ten altered snapshots must fail. The changes remove packages, rules, scenarios, owners, source digests, traceability rows, test mappings, or implementation contracts. Other changes invent qualification or implementation results. This checks source-record integrity. It does not check the product's runtime behavior.

The [local mutation probe](mutation-counterexamples-local.json) records a host run with Z3 4.16.0. It confirms the supplied ingestion logic can count false success from an inconsistent base or a wrong extraction's own negation. It also confirms that a compatible weaker mutant can remain satisfiable for a correct extraction. These results require independent source obligations and mutation classification in the implementation. The cached container probe failed because its image had no Python executable. The subsequent host probe passed; it is not Docker or complete ingestion qualification.

## Remaining delivery work

Implement the complete TypeScript stack against the full inventory. Retain raw measurements, failure results, proof integration, SDK contracts, and every worker cost. The earlier language comparisons are historical research, not a delivery prerequisite. Implement the mapped behaviors and replace planned test identifiers with registered tests as work proceeds. Then verify the complete service, dashboard, federation, private SDK pipeline, and generated documentation. No current result establishes whole-product fitness, host compatibility, or deliverability.
