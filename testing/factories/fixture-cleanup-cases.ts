import { spyOn } from "bun:test";
import { ArtifactRootSql } from "@titan/constants";
import { serveLocal } from "@titan/server";
import { SQL } from "bun";
import { seedArtifactIndex } from "./artifact-index.ts";
import { FixtureDatabase, skill } from "./catalog.ts";
import { serverFixture } from "./server.ts";

export async function fixtureCleanupJourney(mode: string) {
  const neighbor = await serverFixture(true);
  const fixture = await serverFixture(mode !== "empty");
  const extra = await fixture.extraWorkspace("Owned extra fixture");
  const observer = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const kept = await neighbor.catalog.create(neighbor.identity, {
    requestKey: "keep-neighbor",
    content: skill(),
  });
  const keptArtifact = await seedCleanupArtifacts(neighbor);
  if (mode !== "empty") await seedCleanupArtifacts(fixture);
  const stop = fixture.server.stop.bind(fixture.server);
  const shutdown = fixture.telemetry.shutdown.bind(fixture.telemetry);
  const stopped =
    mode === "stop-error" || mode === "both-errors"
      ? spyOn(fixture.server, "stop").mockImplementation(async (close) => {
          await stop(close);
          throw new Error("Synthetic fixture stop failure.");
        })
      : undefined;
  const failed =
    mode === "telemetry-error" || mode === "both-errors"
      ? spyOn(fixture.telemetry, "shutdown").mockImplementation(async () => {
          await shutdown();
          throw new Error("Synthetic fixture telemetry failure.");
        })
      : undefined;
  try {
    if (mode === "database-closed") await fixture.database.close();
    if (mode === "replacement") {
      await fixture.server.stop(true);
      fixture.server = serveLocal(fixture.catalog, fixture.identity, fixture.telemetry);
    }
    const first = fixture.close();
    const repeated = fixture.close();
    const failure = await first.then(
      () => null,
      (error: unknown) => error,
    );
    await repeated.catch(() => undefined);
    const rows = await observer.unsafe(
      "SELECT count(*)::integer AS count FROM titan_workspace WHERE id IN ($1,$2)",
      [fixture.identity.workspaceId, extra.workspaceId],
    );
    const remaining = await observer.unsafe(
      "SELECT count(*)::integer AS count FROM titan_catalog WHERE workspace_id IN ($1,$2)",
      [fixture.identity.workspaceId, extra.workspaceId],
    );
    const preserved = await neighbor.catalog.get(neighbor.identity, { id: kept.id });
    const artifact = await neighbor.catalog.artifacts.read(neighbor.identity, {
      id: keptArtifact.id,
    });
    const requests = await observer.unsafe(
      "SELECT count(*)::integer AS count FROM titan_artifact_root_request WHERE workspace_id=$1",
      [neighbor.identity.workspaceId],
    );
    return {
      removed: rows[0]?.count === 0 && remaining[0]?.count === 0,
      preserved:
        preserved.digest === kept.digest &&
        artifact.id === keptArtifact.id &&
        requests[0]?.count === 1,
      sameClose: first === repeated,
      failures: failure instanceof AggregateError ? failure.errors.length : 0,
      unexpected: failure !== null && !(failure instanceof AggregateError),
    };
  } finally {
    stopped?.mockRestore();
    failed?.mockRestore();
    await fixture.close().catch(() => undefined);
    await observer.close();
    await neighbor.close();
  }
}

async function seedCleanupArtifacts(fixture: Awaited<ReturnType<typeof serverFixture>>) {
  const seeded = await seedArtifactIndex(fixture.database, fixture.identity);
  const root = await fixture.catalog.artifacts.root(fixture.identity, { id: seeded.rootId });
  await fixture.database.unsafe(ArtifactRootSql.remember, [
    fixture.identity.workspaceId,
    fixture.identity.identityId,
    "cleanup-root",
    "cleanup-fixture",
    seeded.rootId,
    JSON.stringify(root),
  ]);
  return seeded;
}
