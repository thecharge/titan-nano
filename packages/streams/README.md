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

## Test results

Producer: `package-streams`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `ce2065214958437137cf9a6081e91c3aef18f92d1ece366b435e5880f7228e0f`.

This output remains staged. The complete documentation gate has not passed.
