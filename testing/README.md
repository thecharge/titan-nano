# @titan/testing

## Responsibilities

Keep test cases, reusable fixtures, native client checks, and guide producers outside product packages.

## Public contract

Run test files from the repository root. Shared fixtures create separate workspace identities and temporary servers. They close owned resources after each journey.

Each server fixture removes only the workspace rows it created. This includes extra workspaces used to test isolation. Cleanup stops the server, flushes telemetry, and closes database connections before it removes those rows. It tries every cleanup step and reports failures. Repeated close calls use the same result.

Command tests also remove their new workspace rows after the process stops. Catalog integration tests use a separate database schema and remove that schema afterward. Cleanup does not search for old test names or remove unrelated workspaces.

File startup cases check that their workspace is gone after source and child processes stop. These checks cover local and container configuration files. A failed cleanup check blocks guide output.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

Run the cleanup failure checks with:

```bash
bun test testing/integration/server/fixture-cleanup.test.ts
bun test testing/e2e/commands/file-configuration.test.ts
```

These checks keep a second workspace intact. They cover normal cleanup, a closed database, a replacement server, and failures during shutdown.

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
- Test data cleanup kept another workspace intact after normal shutdown and an injected stop failure.
- Local and container file startup cases removed their own workspaces after source and child process shutdown.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.3.10.

Input SHA-256: `ce1641eebddf3fa43bbefcc8615ab60c94b9a209c41d951e76ba963531259978`.

This output remains staged. The complete documentation gate has not passed.
