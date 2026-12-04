import { expect, test } from "bun:test";
import { shutdownJourney } from "../../factories/shutdown.ts";

test.each(["first", "second"])("closes the local server resources: %s", async (mode) => {
  const result = await shutdownJourney(mode);
  expect(result).toEqual({ closed: true, serverCalls: 1, telemetryCalls: 1, errors: 0 });
});
test.each([
  { mode: "server", errors: 1 },
  { mode: "telemetry", errors: 1 },
  { mode: "both", errors: 2 },
])("closes PostgreSQL after a shutdown failure in $mode", async ({ mode, errors }) => {
  const result = await shutdownJourney(mode);
  expect(result).toEqual({ closed: true, serverCalls: 1, telemetryCalls: 1, errors });
});
