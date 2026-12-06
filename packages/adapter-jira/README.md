# @titan/adapter-jira

## Responsibilities

Connect Jira Cloud issues and workflows to Titan over `@titan/sdk` with OAuth token renewal, guarded transitions, comments, and conflict handling.

## Public contract

Import `JiraAdapter` from `@titan/adapter-jira`. Register an OAuth connection, verify signed issue events, renew tokens, and run authorized issue transitions.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/provider-adapters.test.ts
```

This file is generated from a passing local test. It remains a development guide.

## Limits

Automated checks run against an isolated local mock Jira server. Live Jira Cloud tenants require explicit host configuration.

## Test results

Producer: `package-adapter-jira`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `211370463454faee2e7893317ce4db9b87fb2eaf8deb5dcd5d3f0f9b5e183d61`.

This output remains staged. The complete documentation gate has not passed.
