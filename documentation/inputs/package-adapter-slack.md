# @titan/adapter-slack

## Responsibilities

Connect Slack threads to Titan over `@titan/sdk` supporting local Socket Mode and hosted HTTP callbacks, actor mapping, replay checks, and rate-limit handling.

## Public contract

Import `SlackAdapter` from `@titan/adapter-slack`. Register a scoped Slack connection, verify signed thread callbacks with mapped actors, and post scoped thread replies.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/provider-adapters.test.ts
```

This file is generated from a passing local test. It remains a development guide.

## Limits

Automated checks run against an isolated local mock Slack server. Live Slack workspaces require explicit host configuration.

{{results}}
