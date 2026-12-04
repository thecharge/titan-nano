# @titan/server-app

## Responsibilities

Start the Titan process and provide local installation and harness commands.

## Public contract

Run `bun run titan check-config` to check runtime settings without a database connection. Run `bun run titan serve` to start the server.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

The server currently binds to loopback. Hosted access and the complete update lifecycle remain unfinished.

{{results}}
