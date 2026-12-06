# Feature switches and API versions

Open Settings and integrations as a workspace owner. Use Catalog changes, Skill discovery, and Event reads and streams to turn those capabilities on or off. Select Preview changes, then Save settings. Changes apply without restarting Titan. Settings, saved data, and history remain available.

Catalog changes controls new create, edit, and archive calls. A change already in progress can finish. Skill discovery controls the skills tools. It does not remove catalog records or replace access rules. Turning off event reads stops new reads and closes open streams at their next checked read. Clients can replay saved events after an owner enables reads again.

These are controls for implemented capabilities. They cannot enable unfinished workflow execution, federation, or provider adapters. Other required feature controls remain unfinished.

## Call API version 1

```bash
curl --fail -X POST http://127.0.0.1:7733/api/v1/catalog.list \
  -H 'Content-Type: application/json' \
  -H 'X-Titan-API-Version: 1' \
  -d '{}'
```

Responses name the API version in X-Titan-API-Version. An unsupported path or header version fails before the operation starts. OpenAPI lists versioned routes. Earlier unversioned paths remain aliases and are marked deprecated in OpenAPI. This does not promise that every earlier preview schema remains compatible. MCP uses its own protocol negotiation.

## Set client retry limits

```typescript
const client = new TitanClient({
  origin: "http://127.0.0.1:7733",
  apiVersion: "1",
  maxAttempts: 3,
  retryDelayMs: 100,
  timeoutMs: 30000,
});
await client.call("catalog.list", {});
```

The SDK permits one to five attempts. Its default is three. It retries temporary network failures and HTTP 429, 502, 503, and 504 responses. The complete call has one deadline. Cancellation also stops a retry wait. Repeated writes keep the same checked request key and body. Other errors do not trigger retries.

The delay grows between attempts with a random offset. Retry-After can specify seconds or a date. A server wait above five seconds returns the failure instead of retrying early. Set maxAttempts to one to disable retries. Event streams do not reconnect automatically. Use the saved cursor when reconnecting.

```mermaid
flowchart LR
  Request[Checked request] --> Attempt[Send one attempt]
  Attempt --> Done[Return checked result]
  Attempt --> Temporary[Temporary failure]
  Temporary --> Limit{Attempts and deadline remain?}
  Limit -->|Yes| Wait[Bounded wait]
  Wait --> Attempt
  Limit -->|No| Stop[Return failure]
```

## OpenCode integration

The installed OpenCode version is checked separately in the Titan mode guide. OpenCode 1.15.13 uses its version 1 configuration format. The newer OpenCode format differs. No compatibility pass for that newer format is claimed.

```bash
bun run titan client-config opencode http://127.0.0.1:7733
bun run titan client-install opencode http://127.0.0.1:7733 /work/my-project /home/me
```

The integration provides installation, MCP discovery, project reminders, and opt-out. It does not yet provide complete Titan work assignment or recovery through OpenCode. Durable workflow recovery, circuit breakers, backups, and complete distributed failure checks remain unfinished.

See the [OpenCode version 1 MCP guide](https://opencode.ai/v1/docs/mcp-servers/) and [HTTP Retry-After rules](https://www.rfc-editor.org/rfc/rfc9110.html#section-10.2.3).

## Test results

Producer: `service-controls`.

Real PostgreSQL and API, MCP, and SDK clients checked feature switches without restarting Titan. The checked API version is 1. Unsupported versions were refused before dispatch.

Runtime: Bun 1.4.5.

Input SHA-256: `cebab50fd24674dac6fd5f96cb59aac0225e6f32b25af1e07124ef14db36aa1b`.

This output remains staged. The complete documentation gate has not passed.
