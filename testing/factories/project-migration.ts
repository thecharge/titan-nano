import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { Catalog, CatalogError } from "@titan/catalog";
import { CatalogSql, DatabaseChanges } from "@titan/constants";
import { DatabaseMigrationRowsSchema } from "@titan/types";
import { SQL } from "bun";
import { FixtureDatabase, newOwner, skill } from "./catalog.ts";
import { saveHistoricalItem, saveHistoricalRun } from "./historical-catalog.ts";

export async function nativeProjectMigration(mode: string) {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_project_migration_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    const prepared = await prepareProjectMigration(database, mode);
    return await checkProjectMigration(database, mode, prepared);
  } finally {
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

async function prepareProjectMigration(database: SQL, mode: string) {
  await database.unsafe(CatalogSql.migrationSchema);
  for (const [index, source] of DatabaseChanges.slice(0, 8).entries()) {
    await database.unsafe(source);
    await database.unsafe(CatalogSql.migrationSave, [
      index + 1,
      createHash("sha256").update(JSON.stringify(source)).digest("hex"),
    ]);
  }
  const owner = newOwner();
  const peer = { ...owner, identityId: crypto.randomUUID(), contextId: crypto.randomUUID() };
  await database.unsafe(FixtureDatabase.workspace, [owner.workspaceId]);
  await database.unsafe(FixtureDatabase.membership, [owner.workspaceId, owner.identityId, "owner"]);
  await database.unsafe(FixtureDatabase.membership, [owner.workspaceId, peer.identityId, "editor"]);
  const projectId = ["private", "private-run", "mixed-run"].includes(mode)
    ? null
    : crypto.randomUUID();
  const item = await saveHistoricalItem(database, owner, {
    ...skill(),
    access: { projectId, readers: mode === "shared" ? [peer.identityId] : [] },
  });
  const legacy = mode.endsWith("-run")
    ? await saveHistoricalRun(
        database,
        owner,
        item,
        mode === "mixed-run" ? crypto.randomUUID() : projectId,
      )
    : null;
  const runBefore = await database.unsafe("SELECT * FROM titan_run ORDER BY id");
  const before = await database.unsafe(
    "SELECT * FROM titan_catalog_revision ORDER BY entry_id,revision",
  );
  const history = DatabaseMigrationRowsSchema.parse(
    await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
  );
  return { owner, peer, projectId, item, legacy, runBefore, before, history };
}

async function checkProjectMigration(
  database: SQL,
  mode: string,
  prepared: Awaited<ReturnType<typeof prepareProjectMigration>>,
) {
  const { owner, peer, projectId, item, legacy, runBefore, before, history } = prepared;
  if (mode === "collision") await database.unsafe("CREATE TABLE titan_project (invalid text)");
  if (mode === "missing-owner")
    await database.unsafe("DELETE FROM titan_membership WHERE workspace_id=$1 AND identity_id=$2", [
      owner.workspaceId,
      owner.identityId,
    ]);
  const catalog = new Catalog(database);
  const failure = await catalog.initialize().then(
    () => null,
    (error: unknown) => error,
  );
  const failedHistory = DatabaseMigrationRowsSchema.parse(
    await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
  );
  if (mode === "collision") await database.unsafe("DROP TABLE titan_project");
  if (mode === "missing-owner")
    await database.unsafe(FixtureDatabase.membership, [
      owner.workspaceId,
      owner.identityId,
      "owner",
    ]);
  await catalog.initialize();
  await catalog.initialize();
  const after = await database.unsafe(
    "SELECT * FROM titan_catalog_revision ORDER BY entry_id,revision",
  );
  const versions = DatabaseMigrationRowsSchema.parse(
    await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
  );
  const actor = { ...owner, contextId: crypto.randomUUID() };
  if (projectId !== null)
    await catalog.projectContexts.select(actor, {
      requestKey: "select",
      expectedRevision: 0,
      projectId,
    });
  const retained = await catalog.get(actor, { id: item.id });
  const runAfter = await database.unsafe("SELECT * FROM titan_run ORDER BY id");
  const legacyActor = { ...actor, contextId: crypto.randomUUID() };
  if (legacy?.workflow.content.access?.projectId)
    await catalog.projectContexts.select(legacyActor, {
      requestKey: "legacy-select",
      expectedRevision: 0,
      projectId: legacy.workflow.content.access.projectId,
    });
  const runRead = legacy
    ? await catalog.runs.read(legacyActor, { id: legacy.id }).then(
        (record) => isDeepStrictEqual(record, legacy),
        (error: unknown) =>
          error instanceof CatalogError && error.code === "NOT_FOUND"
            ? false
            : Promise.reject(error),
      )
    : null;
  const runStopped = legacy
    ? (await catalog.runs.stop(owner, { id: legacy.id, requestKey: "stop" })).state === "cancelled"
    : null;
  const projects = await catalog.projects.list(owner, {});
  let shared = false;
  if (mode === "shared") {
    await catalog.projectContexts.select(peer, {
      requestKey: "select",
      expectedRevision: 0,
      projectId,
    });
    shared = (await catalog.get(peer, { id: item.id })).id === item.id;
  }
  const privateHidden =
    projectId === null
      ? false
      : await catalog.get(owner, { id: item.id }).then(
          () => false,
          (error: unknown) => error instanceof CatalogError && error.code === "NOT_FOUND",
        );
  return {
    failure,
    rollback: failure === null || isDeepStrictEqual(failedHistory, history),
    preserved: isDeepStrictEqual(before, after),
    runsPreserved: isDeepStrictEqual(runBefore, runAfter),
    runRead,
    runStopped,
    migrations: isDeepStrictEqual(history, versions.slice(0, 8)),
    versions: versions.map((row) => row.version),
    retained: isDeepStrictEqual(retained, item),
    projects: projects.length,
    privateHidden,
    shared,
  };
}
