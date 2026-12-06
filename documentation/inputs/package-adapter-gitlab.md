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

{{results}}
