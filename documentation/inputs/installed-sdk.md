# Build and check the SDK

Run these commands from the repository root with the saved Bun version.

```bash
bun install --ignore-scripts
bun run build:sdk
```

The build writes the SDK package to `dist/sdk`. It includes JavaScript, TypeScript declarations, a private package manifest, and the license. The package requires the saved Zod version. It does not require repository packages, Bun types, or server telemetry packages.

The SDK uses the same operation schemas as the HTTP API and Model Context Protocol (MCP). The current operations include saved drafts, skill discovery, artifact root registration, metadata reads, and library events. The event stream uses server-sent events (SSE), which send records over an open HTTP connection. The SDK checks inputs and outputs, limits response bytes, and cancels open requests when iteration ends.

Use HTTPS for a remote origin. Unencrypted HTTP is accepted only for loopback hosts. An origin cannot include credentials, a path, a query, or a fragment. Set the request timeout through `timeoutMs`. Pass an abort signal to stop a call or event stream. The local server does not yet implement distributed authentication.

The installed consumer scenario requires PostgreSQL, npm, Node, and the saved Bun version. Start the owned test database with the documented container command before running it.

```bash
bun test testing/e2e/server/installed-sdk.test.ts
```

The scenario creates an isolated npm registry fixture inside the test process. It serves only the packed SDK and saved Zod package. npm installs these packages into a temporary consumer folder. The scenario removes that folder and stops its fixture server after the checks. This test fixture is not Titan's built-in private registry.

## Resume event reads after a disconnect

Use `events()` for one connection. Use `watchEvents()` to reconnect from the last delivered event. The watcher skips repeated sequence numbers. It sends the saved sequence in the request body and the `Last-Event-ID` header. It checks access again when it connects. The default limit is three connection attempts within a 30-second window. Set `maxAttempts`, `retryDelayMs`, and `timeoutMs` when creating the client. Retry delays increase and include random variation. Exhausted attempts raise `UNAVAILABLE`. Invalid responses and denied access stop recovery. An abort signal stops open reads and retry delays.

```typescript
import { TitanClient } from "@titan/sdk";

const client = new TitanClient({
  origin: "http://127.0.0.1:7733",
  maxAttempts: 3,
  retryDelayMs: 100,
  timeoutMs: 30000,
});
const stop = new AbortController();
for await (const event of client.watchEvents({ after: "0" }, stop.signal)) {
  console.log(event.sequence, event.entryId);
  break;
}
```

```mermaid
sequenceDiagram
  participant Client as Installed SDK
  participant Titan
  participant Database as PostgreSQL
  Client->>Titan: Read events after saved sequence
  Titan->>Database: Check access and read committed events
  Database-->>Titan: Committed events
  Titan-->>Client: Event
  Note over Client,Titan: Connection closes and Titan restarts
  Client->>Titan: Reconnect after last delivered sequence
  Titan->>Database: Check current access and read later events
  Database-->>Titan: Later events
  Titan-->>Client: Later events
```

The installed tests replace the Titan server and use a local proxy to close streams or repeat saved events. Real PostgreSQL retains the events. These tests do not establish uninterrupted availability, retention-gap recovery, or complete component fault tolerance. Event sequence filtering prevents repeated delivery within one watcher. It does not make actions taken by your application exactly once. Save your own progress when your application needs recovery after it stops.

Event reads accept LF, CRLF, and CR line endings, including line endings split between network reads. Comments can appear beside an event. Titan still checks each event against its data contract and sequence number. Invalid or failed events stop the read. The parser retains its existing input limits. These line ending and comment rules follow the [HTML event stream format](https://html.spec.whatwg.org/multipage/server-sent-events.html#parsing-an-event-stream).

The SDK does not yet implement every required Titan capability. SDK generation from OpenAPI, full private registry operations, package signing, and update recovery remain open delivery work.

{{results}}
