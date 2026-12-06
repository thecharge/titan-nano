# Discover Titan capabilities

Ask Titan which operations this running server exposes before you plan work. Discovery reads the shared operation registry. It does not list planned features as working tools.

## Find operations

Use the `capabilities_list` MCP tool with `{}`. Use `about` to check the running version, dashboard address, and basic health checks. Open **About Titan** in the dashboard to see the same operation list.

```bash
curl --fail http://127.0.0.1:7733/capabilities
curl --fail 'http://127.0.0.1:7733/capabilities?search=skills&limit=1&offset=0'
curl --fail http://127.0.0.1:7733/api/v1/capabilities.list \
  -H 'content-type: application/json' \
  --data '{"search":"skills","limit":1}'
```

The result includes server and API versions, contract URLs, and registered operations. Each operation names its MCP tool, HTTP address, description, roles, and read-only state. The stream field identifies operations that can return server-sent events. Read the input and output schemas from the returned `openapiUrl`.

`enabled` means the workspace feature switch permits the operation. `permitted` means your current workspace role permits it. `available` means both checks pass. Each call checks its inputs and item access again. A listed operation does not grant access to another person's private items.

```typescript
import { TitanClient } from "@titan/sdk";

const titan = new TitanClient({ origin: "http://127.0.0.1:7733" });
const page = await titan.call("capabilities.list", { search: "skills", limit: 1 });
console.log(page.result.capabilities);
if (page.result.nextOffset !== null) {
  console.log(await titan.call("capabilities.list", {
    search: "skills", limit: 1, offset: page.result.nextOffset,
  }));
}
```

Search matches operation names, tool names, and descriptions. The maximum page size is 100 operations. Changes to workspace grants and feature switches apply to the next discovery call without a restart.

```mermaid
flowchart LR
  Client[Harness or person] --> Discovery[Capability discovery]
  Registry[Registered operations] --> Discovery
  Access[Current role and switches] --> Discovery
  Discovery --> Contracts[API contracts]
  Discovery --> Tools[MCP tools]
  Discovery --> Dashboard[About Titan]
```

## Check the connection skill and hooks

The installed connection skill calls `about`, then `capabilities_list`, then the skill catalog. Work skills remain in Titan MCP. The connection file does not create another skill catalog.

Run the local checks below. They use isolated profiles and no paid model requests.

```bash
bun test testing/e2e/server/discovery.test.ts
bun test testing/e2e/commands/harness.test.ts
```

Harness snapshots record scrubbed settings, the connection skill, and scripted hook events. They cover Codex, Claude Code, Antigravity, OpenCode, and T3 Code. Repeat tests compare against the saved snapshots and fail when behavior changes. Review a changed snapshot before accepting it. Do not refresh it to hide a failure.

The scripted events test expected hook behavior. They do not prove that a native client emits each event. Installed client checks read configuration for Codex, Claude Code, Antigravity, and OpenCode. OpenCode also loads the generated plugin and checks its actual hook functions. T3 Code has a settings fixture. A running T3 Code session remains untested. Native hook trust and live model choices remain untested.

Snapshots check reminders, mode opt-out, project boundaries, repeated installation, and calls to Titan itself. These checks do not prove the full multiplayer work loop. Workflow execution and full v2 delivery remain unfinished.

## Test results

Producer: `capability-discovery`.

Real PostgreSQL, HTTP, MCP, and SDK calls returned the same registered tools and API contracts. Tests checked live switches, reader limits, removed access, invalid inputs, pagination, and foreign origins. The About page showed the registered operations. Full workflow execution remains unfinished.

Runtime: Bun 1.4.5.

Input SHA-256: `e4274ef5a742e54de1ab105d281f7e63ce8e0a1961a8d2cc49aff2d2ff2ac933`.

This output remains staged. The complete documentation gate has not passed.

Each harness also gets a scripted MCP session against the real server and PostgreSQL. The session discovers capabilities, creates a skill, lists it, and reads its saved revision. Saved snapshots include the operation contract hash. Changed schemas fail the comparison. This session does not claim that a native model selected the calls.
