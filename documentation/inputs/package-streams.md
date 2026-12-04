# @titan/streams

## Responsibilities

Read bounded byte streams and write private files with an atomic rename.

## Public contract

Import `readResponseBytes`, `readFileBytes`, or `atomicWrite` from `@titan/streams`. Pass an explicit byte limit when reading.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Atomic replacement applies to one file. It does not make several file writes or database changes one transaction.

{{results}}
