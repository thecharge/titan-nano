# @titan/telemetry

## Responsibilities

Record scoped OpenTelemetry traces, logs, and metrics in the same PostgreSQL database.

## Public contract

Import `Telemetry` from `@titan/telemetry`. Wrap work with `run`, flush recorded signals before inspection, and call `shutdown` when the process stops.

## Verification

Run this command from the repository root with the local PostgreSQL test database running:

```bash
bun test testing/e2e/server/package-guides.test.ts
```

The test starts the actual Titan command and a test-owned server. It writes a skill through the SDK and reads it through MCP. It checks the dashboard, OpenAPI, and recorded telemetry. The same journey checks how these workspace packages work together.

This file is generated from a passing local test. It remains a development guide. It does not declare the full release complete.

## Limits

Stored telemetry proves only the recorded operation. Complete distributed trace links and release workload measurements remain unfinished.

{{results}}
