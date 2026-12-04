# @titan/messages

## Responsibilities

Keep visible text and rendered page content separate from service decisions.

## Public contract

Import named messages and render functions from `@titan/messages`. The server uses these exports for dashboard pages and safe error text.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Rendered text does not grant access or prove that a workflow ran. The service must check each operation.

{{results}}
