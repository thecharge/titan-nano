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

## Test results

Producer: `package-adapter-slack`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `645b2590e92a17b4a0265edc37592b3568a1cf88f620d928587a5a3788495b45`.

This output remains staged. The complete documentation gate has not passed.
