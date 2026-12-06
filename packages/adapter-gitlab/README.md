# @titan/adapter-gitlab

## Responsibilities

Connect hosted and self-managed GitLab instances to Titan over `@titan/sdk` with version declarations, instance isolation, token rotation, and verified merge request webhooks.

## Public contract

Import `GitLabAdapter` from `@titan/adapter-gitlab`. Register a versioned connection, verify signed merge request webhooks, rotate access tokens, and post authorized merge request notes.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/provider-adapters.test.ts
```

This file is generated from a passing local test. It remains a development guide.

## Limits

Automated checks run against an isolated local mock GitLab server. Live external GitLab instances require explicit host configuration.

## Test results

Producer: `package-adapter-gitlab`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `986d69329a9712ad589797848d36e1666db8f279a50aae162ad8aa4f3444ff3e`.

This output remains staged. The complete documentation gate has not passed.
