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

{{results}}
