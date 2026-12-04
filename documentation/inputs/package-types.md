# @titan/types

## Responsibilities

Define checked data shapes and exported TypeScript contracts.

## Public contract

Import schemas from `@titan/types`. Parse untrusted input before a catalog or transport operation. `CreateCatalogSchema` checks catalog create requests.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

A valid data shape does not prove that a claim is true. Runtime access and revision checks remain required.

{{results}}
