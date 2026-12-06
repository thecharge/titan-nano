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

{{results}}
