import { FixtureDatabase } from "./catalog.ts";
import { serverFixture } from "./server.ts";

export async function dashboardDatabaseFailure(path: string, closed: boolean) {
  const fixture = await serverFixture();
  try {
    if (closed) {
      await fixture.telemetry.shutdown();
      await fixture.database.close();
    }
    const response = await fetch(new URL(path, fixture.server.url));
    const text = await response.text();
    return {
      status: response.status,
      databaseUrl: text.includes(FixtureDatabase.url),
      databaseError: text.includes("ERR_POSTGRES") || text.includes("Connection closed"),
      internal: text.includes("INTERNAL_ERROR"),
    };
  } finally {
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  }
}
