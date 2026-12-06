# Configure scripts, API adapters, and MCP servers

A component is a saved connection or script with named routes and settings. Titan keeps its versions, owner, reader grants, and saved changes in PostgreSQL.

This guide covers draft authoring. Routing, execution, secret lookup, and live connection checks are not ready. Saving a draft starts no program and contacts no external server.

## Choose a component type

Open **Components** in the dashboard. Choose a type under **Connection settings**.

| Type                                      | Fields to fill             |
| ----------------------------------------- | -------------------------- |
| API adapter                               | Server URL                 |
| MCP server over HTTP                      | Server URL                 |
| MCP server over standard input and output | Program and arguments      |
| Script                                    | Script language and source |

A missing program or language does not prevent saving a draft. Set the time limit and maximum active calls. These values describe future execution limits. They do not start an executor.

Add routes with a name, target operation, and description. Add public settings or secret IDs. Leave the public value empty when you use a secret ID. Do not enter credentials in URLs, arguments, script text, or public settings. Secret IDs are draft references. Titan does not resolve them yet.

## Use the API, MCP, or SDK

All component records use the existing catalog operations. Use `catalog_create`, `catalog_get`, `catalog_update`, and `catalog_delete` through MCP. Use `catalog_list` with `kind` set to `component` to find records you can read. Send the saved revision when you edit or archive a record.

```bash
curl --fail-with-body http://127.0.0.1:7733/api/v1/catalog.list \
  -H 'Content-Type: application/json' \
  -d '{"kind":"component","limit":20}'
```

```typescript
import { TitanClient } from "@titan/sdk";

const titan = new TitanClient({ origin: "http://127.0.0.1:7733" });
const page = await titan.call("catalog.list", { kind: "component", limit: 20 });
for (const item of page.result) console.log(item.id, item.content.title);
```

Catalog events report saved component changes. Read them through `events_read`, HTTP, or the SDK event stream. A saved event records a catalog change. It does not report a completed external action.

```mermaid
flowchart LR
  User[Person or harness] --> Titan[Titan catalog]
  Titan --> Draft[Versioned component draft]
  Draft --> Settings[Dashboard settings]
  Draft --> Read[API and MCP reads]
  Draft --> Events[Saved changes and SSE]
```

## Inspect the forms

The tests fill named controls for each type on wide and narrow screens.

![API adapter settings](./images/component-api-1440.png)

![MCP server settings](./images/component-mcp-http-1440.png)

![Local MCP program settings](./images/component-mcp-stdio-1440.png)

![Script settings on a narrow screen](./images/component-script-320.png)

## Check the limits

Draft URLs allow HTTPS, or HTTP on loopback hosts. URLs reject embedded credentials, query strings, and fragments. A component has at most 64 settings and 64 declared routes. Names must be unique within each list. Titan refuses mixed connection types, invalid revisions, and changes from readers or revoked users.

The full integration layer still needs connection checks, checked route contracts, runtime grants, cancellation, recovery, and telemetry tests. These authoring results do not qualify that missing behavior.

## Test results

Producer: `component-authoring`.

API, HTTP MCP, standard input and output MCP, and script drafts passed create, read, edit, archive, and saved-version checks. HTTP, MCP, the SDK, and SSE read the saved records and events. Browser forms saved all four types at 320 and 1440 CSS pixels without measured accessibility violations, page errors, or external requests. Missing programs and script languages did not prevent authoring. No component was executed or contacted. Live routing, secret resolution, protocol discovery, and full product acceptance remain unfinished.

Runtime: Bun 1.4.5.

Input SHA-256: `e4e0a8b0ffa48cd661fd412aab58f1b3a98d1817ef6399e4903ed1214b0a501e`.

This output remains staged. The complete documentation gate has not passed.
