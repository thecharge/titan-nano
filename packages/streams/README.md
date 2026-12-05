# @titan/streams

## Responsibilities

Read bounded byte streams, write private files with an atomic rename, and run bounded parallel work.

## Public contract

Import `readResponseBytes`, `readFileBytes`, or `atomicWrite` from `@titan/streams`. Pass an explicit byte limit when reading.

Use `mapCapped(items, limit, action)` to run work with a parallel limit. It copies the input list before starting work. It starts each action only when a place is free. Results retain input order. The contract permits at most eight active actions and 4,096 items in one call.

After a failure, it starts no more actions. It waits for active actions to finish before it rejects with the first error. This also applies when an action rejects with `null` or `undefined`.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Atomic replacement applies to one file. It does not make several file writes or database changes one transaction.

Each action must set its own time limit and release its resources. The parallel helper does not cancel active actions.

## Test results

Producer: `package-streams`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `47ea14f2204a25f0c15ffb0cff21fc3616973f66b948b7f75e3ddbc770a55d36`.

This output remains staged. The complete documentation gate has not passed.
