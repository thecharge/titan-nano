# @titan/catalog

## Responsibilities

`queryBeforeDeadline` bounds a database read and asks the query to cancel when its time limit ends.

Store versioned catalog drafts, saved harness tasks, workspace settings, events, and telemetry in PostgreSQL.

## Public contract

Import `Catalog` from `@titan/catalog`. Pass a database connection, then initialize the schema. Each call needs an identity with current workspace access. Use `Catalog.runs` to start, read, claim, report, cancel, and inspect saved workflow tasks. A run pins the selected workflow, skills, and personas. Each call checks current access to those inputs.

`Catalog.artifacts` reads stored artifact facts. Use `root` and `roots` for root records. Use `read`, `list`, and `revision` for file metadata and ready revisions. Requests check current user and project access. Pages use an `after` identifier and a bounded `limit`. Root paths and private object keys stay out of these results.

Use `Catalog.artifacts.registerRoot` to register a folder with an owner-approved user or project scope. Pass the trusted `checkArtifactRootRegistration` function from `@titan/storage`. This function checks the local filesystem before the transaction saves the root. The catalog checks current approval rights and serializes registration across workspace boundaries. Repeating the same request rechecks access and the saved directory identity. Changing a request with the same key fails.

The returned record omits the private folder path. The operation registry exposes root registration and metadata reads through HTTP, MCP, and the SDK. These methods do not transfer file bytes. Upload and download delivery remain open.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Knowledge remains an unchecked draft. The ingestion checks and complete script catalog remain unfinished. Connected harnesses perform saved tasks; Titan does not execute their scripts on this host. Saved reports do not replace independent review or release checks.

## Test results

Producer: `package-catalog`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- Artifact index reads retained user and project facts after reopening the catalog. Private paths and object keys stayed hidden.
- Root registration retained user and project folders after reopening the catalog. Reader and missing-project approval requests were refused.
- Index reads refused another user and a removed project member. These checks did not upload or download files through Titan.
- HTTP, MCP, and SDK calls registered user and project roots and read seeded artifact metadata. Replies hid folder paths and object keys.
- Service calls refused reader approval, symbolic links, private user reads, and removed project members. These checks did not transfer file bytes.
- Wide and narrow browser pages registered user and project folders, searched seeded metadata, and selected revision facts. Reader and symbolic link approvals were refused.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `af164d0e398abe334a1286b305a6ce30b1c1baa3785b5145dec2686d47fab7ca`.

This output remains staged. The complete documentation gate has not passed.
