# @titan/catalog

## Responsibilities

`queryBeforeDeadline` bounds a database read and asks the query to cancel when its time limit ends.

Store versioned catalog drafts, saved harness tasks, workspace settings, events, and telemetry in PostgreSQL.

## Public contract

Import `Catalog` from `@titan/catalog`. Pass a database connection, then initialize the schema. Each call needs an identity with current workspace access. Use `Catalog.runs` to start, read, claim, report, cancel, and inspect saved workflow tasks. A run pins the selected workflow, skills, and personas. Each call checks current access to those inputs.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Knowledge remains an unchecked draft. The ingestion checks and complete script catalog remain unfinished. Connected harnesses perform saved tasks; Titan does not execute their scripts on this host. Saved reports do not replace independent review or release checks.

{{results}}
