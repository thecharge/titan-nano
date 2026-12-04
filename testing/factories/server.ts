import { Catalog } from "@titan/catalog";
import { AccessRole } from "@titan/constants";
import { serveLocal } from "@titan/server";
import { Telemetry } from "@titan/telemetry";
import { SQL } from "bun";
import { FixtureDatabase, newOwner } from "./catalog.ts";

export async function serverFixture(seed = false) {
  const database = new SQL(FixtureDatabase.url, { max: 2, connectionTimeout: 5 });
  const catalog = new Catalog(database);
  await catalog.initialize();
  const identity = newOwner();
  if (seed) await catalog.initializeOwner(identity, "First-use Titan workspace");
  else {
    await database.unsafe(FixtureDatabase.workspace, [identity.workspaceId]);
    await database.unsafe(FixtureDatabase.membership, [
      identity.workspaceId,
      identity.identityId,
      AccessRole.owner,
    ]);
  }
  const telemetry = new Telemetry(database);
  const server = serveLocal(catalog, identity, telemetry);
  return { database, catalog, identity, telemetry, server };
}

export { api, mcpClient } from "./server-client.ts";

export async function changedGrants<T>(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  mode: string,
  work: () => Promise<T>,
): Promise<T> {
  await fixture.database.unsafe(FixtureDatabase.permissions, [
    fixture.identity.workspaceId,
    fixture.identity.identityId,
    mode !== "revoked",
    "reader",
  ]);
  try {
    return await work();
  } finally {
    await fixture.database.unsafe(FixtureDatabase.permissions, [
      fixture.identity.workspaceId,
      fixture.identity.identityId,
      true,
      "owner",
    ]);
  }
}
