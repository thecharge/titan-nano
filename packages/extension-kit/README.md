# @titan/extension-kit

## Responsibilities

Provide declarative and isolated-adapter extension starters, loopback endpoint guards, webhook signing, and a local conformance runner.

## Public contract

Import `createDeclarativeExtensionManifest`, `createIsolatedAdapterManifest`, `runExtensionConformance`, `assertIsolatedLocalEndpoint`, and `signAdapterPayload` from `@titan/extension-kit`.

The conformance runner exercises install, upgrade, rollback, and removal through `@titan/sdk` without changing Titan core.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/provider-adapters.test.ts
```

This file is generated from a passing local test. It remains a development guide.

## Limits

Isolated conformance checks run against local loopback mock servers. Live external provider accounts remain out of scope.

## Test results

Producer: `package-extension-kit`.

- The local command started and stopped with real PostgreSQL.
- The SDK created a skill. MCP read the same saved revision.
- Two bounded parallel SDK reads returned the same saved skill.
- The test checked HTTP dashboard and OpenAPI responses and flushed operation telemetry.
- This is a workspace integration check. Full release and installed-package checks remain separate.

Runtime: Bun 1.4.5.

Input SHA-256: `433d5516e8489a8533e4c8978039cfca1422804f456827c595f307b616eab7c5`.

This output remains staged. The complete documentation gate has not passed.
