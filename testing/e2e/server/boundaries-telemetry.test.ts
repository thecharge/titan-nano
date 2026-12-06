import { expect, test } from "bun:test";
import {
  stackOwnershipAndSingleServiceBoundaryJourney,
  telemetryContextAndLifecycleCoverageJourney,
} from "../../factories/boundaries-telemetry.ts";

test("propagates W3C traceparent and safe correlation baggage into retained OpenTelemetry while stripping sensitive baggage keys", async () => {
  const result = await telemetryContextAndLifecycleCoverageJourney();
  expect(result.apiStatus).toBe(200);
  expect(result.parsedTraceId).toBe("4bf92f3577b34da6a3ce929d0e0e4736");
  expect(result.parsedParentSpanId).toBe("00f067aa0ba902b7");
  expect(result.parsedCorrelationId).toBe("retry-42");
  expect(result.rejectedSensitiveKeys).toBe(3);
  expect(result.emptyTraceNull).toBe(true);
  expect(result.invalidTraceNull).toBe(true);
  expect(result.signalsComplete).toBe(true);
  expect(result.propagatedTraceSaved).toBe(true);
  expect(result.sensitiveBaggageExcluded).toBe(true);
}, 30000);

test("enforces bounded non-root container authority, TypeScript ownership, blocking gates, and single Titan plus PostgreSQL architecture", async () => {
  const result = await stackOwnershipAndSingleServiceBoundaryJourney();
  expect(result.dockerfileNonRootBun).toBe(true);
  expect(result.noPrivilegedOrDockerSocket).toBe(true);
  expect(result.singleServerAndPostgresOnly).toBe(true);
  expect(result.allRequiredGatesPresent).toBe(true);
  expect(result.typescriptWorkspacesPresent).toBe(true);
}, 15000);
