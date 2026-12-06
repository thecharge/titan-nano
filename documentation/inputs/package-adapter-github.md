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

{{results}}
