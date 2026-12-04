# @titan/constants

## Responsibilities

Keep shared operation names, limits, storage statements, and policy values in one place.

## Public contract

Import `CatalogKind` and `OperationName` from `@titan/constants`. Use shared values instead of local copies.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Constants describe the current implementation. A named setting or task does not prove its complete release behavior.

{{results}}
