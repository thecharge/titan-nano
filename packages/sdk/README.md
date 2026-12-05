# @titan/sdk

## Responsibilities

Call the Titan API and read its event stream from TypeScript or JavaScript.

## Public contract

Import `TitanClient` from `@titan/sdk`. Create it with a checked server origin. Call `about` to inspect the connected server.

## Start with the installed package

Install the private SDK archive into your own project:

```bash
npm install /path/to/titan-sdk-0.2.0-alpha.1.tgz
```

Start Titan first. Save this example as `quick-start.mjs`:

```typescript
import { TitanClient } from "@titan/sdk";

const titan = new TitanClient({
  origin: process.argv[2] ?? "http://127.0.0.1:7733",
});
const reply = await titan.call("about", {});
console.log(JSON.stringify({
  version: reply.result.version,
  dashboardUrl: reply.result.dashboardUrl,
}));
```

Run it with Bun or Node. Pass your Titan address when it uses another port:

```bash
bun quick-start.mjs http://127.0.0.1:7733
node quick-start.mjs http://127.0.0.1:7733
```

The reply gives the server version and dashboard address. Remote addresses require HTTPS. The SDK refuses credentials, path segments, query fields, or fragments in a server origin. Local HTTP is limited to loopback addresses.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

This workspace test uses source exports. Installed Bun and Node consumers have a separate end-to-end test. The complete v2 API remains unfinished.

## Test results

Producer: `package-sdk`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `d183996f8471318c94bd6aee4f35d15fd11c613486b471f441b928f04fb67f70`.

This output remains staged. The complete documentation gate has not passed.
