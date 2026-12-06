# @titan/server

## Responsibilities

Expose the shared operations through HTTP, MCP, streams, and the dashboard.

## Public contract

Import `serveLocal` from `@titan/server`. Pass the catalog, current identity, and telemetry. The returned server reports its selected local URL.

Build tools can call `buildDashboardAsset` to build the compressed browser code. It returns a Base64 string of gzip bytes. The function uses the pinned Bun build command and rejects a failed build.

The shared registry exposes `artifacts.roots.register`, `artifacts.roots.read`, `artifacts.roots.list`, `artifacts.read`, `artifacts.list`, and `artifacts.revisions.read`. Root registration requires current owner rights and a checked local folder. Reads enforce current user and project scope. Public replies omit folder paths and object keys. Metadata reads do not transfer file bytes.

The About page reads bounded discovery pages until it has shown every registered operation.

Use the Artifacts dashboard page to register a folder in your current user or project space. Search the file list and select a revision to read its checked facts. Folder paths and private object keys stay out of public results. Upload, download, preview, and deletion controls remain open delivery work.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Local mode uses the configured owner identity. Hosted authentication, full workflow runtime, and federation remain unfinished.

## Test results

Producer: `package-server`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- HTTP, MCP, and SDK calls registered user and project roots and read seeded artifact metadata. Replies hid folder paths and object keys.
- Service calls refused reader approval, symbolic links, private user reads, and removed project members. These checks did not transfer file bytes.
- Wide and narrow browser pages registered user and project folders, searched seeded metadata, and selected revision facts. Reader and symbolic link approvals were refused.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `29cce6127f47186c05ef628aa0f99d902587dc005dc7e3e4dec6d66bacdd5c01`.

This output remains staged. The complete documentation gate has not passed.
