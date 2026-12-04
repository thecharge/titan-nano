import { spyOn } from "bun:test";
import { stopLocal } from "@titan/server";
import { serverFixture } from "./server.ts";

export async function shutdownJourney(mode: string) {
  const fixture = await serverFixture();
  const stop = fixture.server.stop.bind(fixture.server);
  const shutdown = fixture.telemetry.shutdown.bind(fixture.telemetry);
  const server = spyOn(fixture.server, "stop").mockImplementation(async (close) => {
    await stop(close);
    if (mode === "server" || mode === "both") throw new Error("Fixture stop error");
  });
  const telemetry = spyOn(fixture.telemetry, "shutdown").mockImplementation(async () => {
    await shutdown();
    if (mode === "telemetry" || mode === "both") throw new Error("Fixture telemetry error");
  });
  try {
    const error = await stopLocal(fixture.server, fixture.telemetry, fixture.database).then(
      () => null,
      (failure: unknown) => failure,
    );
    const closed = await fixture.database.unsafe("SELECT 1").then(
      () => false,
      () => true,
    );
    return {
      closed,
      serverCalls: server.mock.calls.length,
      telemetryCalls: telemetry.mock.calls.length,
      errors: error instanceof AggregateError ? error.errors.length : 0,
    };
  } finally {
    server.mockRestore();
    telemetry.mockRestore();
    await stop(true).catch(() => undefined);
    await shutdown().catch(() => undefined);
    await fixture.database.close();
  }
}
