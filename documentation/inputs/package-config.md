# @titan/config

## Responsibilities

Read runtime settings and create checked client and storage plans.

## Public contract

Import `configuration` or `mcpClientSetup` from `@titan/config`. Runtime settings use the `TITAN_` environment prefix.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Some server configuration changes still require a new process. Complete hot configuration is an open requirement.

{{results}}
