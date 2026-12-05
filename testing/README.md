# @titan/testing

## Responsibilities

Keep test cases, reusable fixtures, native client checks, and guide producers outside product packages.

## Public contract

Run test files from the repository root. Shared fixtures create separate workspace identities and temporary servers. They close owned resources after each journey.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Local mocks and deterministic model replies do not measure live model choices or qualify another operating system.

## Test results

Producer: `package-testing`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `668a21b46c131bc1e01cacf31d1a537567e48ed900458303e4af5a939b73be66`.

This output remains staged. The complete documentation gate has not passed.
