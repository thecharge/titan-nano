# @titan/types

## Responsibilities

Define checked data shapes and exported TypeScript contracts.

## Public contract

Import schemas from `@titan/types`. Parse untrusted input before a catalog or transport operation. `CreateCatalogSchema` checks catalog create requests.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

A valid data shape does not prove that a claim is true. Runtime access and revision checks remain required.

## Test results

Producer: `package-types`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `fc2efad21755fb9da89da88d71632d9eb50a4307ee1d1e04d9cf6dab27eac00e`.

This output remains staged. The complete documentation gate has not passed.
