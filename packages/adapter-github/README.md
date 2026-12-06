# @titan/adapter-github

## Responsibilities

Connect GitHub repositories and pull requests to Titan over `@titan/sdk` with signed webhook verification and authorized review write-back without GitHub Actions.

## Public contract

Import `GitHubAdapter` from `@titan/adapter-github`. Register a scoped connection, verify signed issue webhooks, post authorized review comments, and rotate or revoke installation tokens.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/provider-adapters.test.ts
```

This file is generated from a passing local test. It remains a development guide.

## Limits

Automated checks run against an isolated local mock GitHub server. Live external GitHub installations require explicit host configuration.

## Test results

Producer: `package-adapter-github`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `1a0c03d69d5afc7233c5a29f97b9b180ee8b93067cc4803842217df4ad12b133`.

This output remains staged. The complete documentation gate has not passed.
