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

## Test results

Producer: `package-config`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `f21f1e69828e49d42e6c14da2f696c7df4fdc24feb7de93c4d1b8fcc00c495d4`.

This output remains staged. The complete documentation gate has not passed.
