# @titan/server

## Responsibilities

Expose the shared operations through HTTP, MCP, streams, and the dashboard.

## Public contract

Import `serveLocal` from `@titan/server`. Pass the catalog, current identity, and telemetry. The returned server reports its selected local URL.

Build tools can call `buildDashboardAsset` to build the compressed browser code. It returns a Base64 string of gzip bytes. The function uses the pinned Bun build command and rejects a failed build.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Local mode uses the configured owner identity. Hosted authentication, full workflow runtime, and federation remain unfinished.

## Test results

Producer: `package-server`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `bbf795384dc51ec9da1262c12ceaddf188bd8dbd200961e6071b00b9511a7a1e`.

This output remains staged. The complete documentation gate has not passed.
