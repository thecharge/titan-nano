import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { Catalog } from "@titan/catalog";
import { CatalogSql, DatabaseChanges } from "@titan/constants";
import { DatabaseMigrationRowsSchema, DatabaseTableRowsSchema } from "@titan/types";
import { SQL } from "bun";
import { FixtureDatabase, newOwner, skill } from "./catalog.ts";
import { saveHistoricalItem } from "./historical-catalog.ts";

async function prepareArtifactMigration(database: SQL, previousCount: number) {
  await database.unsafe(CatalogSql.migrationSchema);
  for (const [index, source] of DatabaseChanges.slice(0, previousCount).entries()) {
    await database.unsafe(source);
    await database.unsafe(CatalogSql.migrationSave, [
      index + 1,
      createHash("sha256").update(JSON.stringify(source)).digest("hex"),
    ]);
  }
  const owner = newOwner();
  await database.unsafe(FixtureDatabase.workspace, [owner.workspaceId]);
  await database.unsafe(FixtureDatabase.membership, [owner.workspaceId, owner.identityId, "owner"]);
  const original = await saveHistoricalItem(database, owner, skill());
  const before = await artifactMigrationFacts(database);
  return { owner, original, before, tables: await artifactMigrationTables(database) };
}

async function artifactMigrationFacts(database: SQL) {
  return {
    history: DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    ),
    records: await database.unsafe(
      "SELECT * FROM titan_catalog_revision ORDER BY entry_id,revision",
    ),
  };
}

export async function nativeArtifactMigration(mode: string, previousCount = 9) {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_artifact_migration_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    const prepared = await prepareArtifactMigration(database, previousCount);
    return await checkArtifactMigration(database, mode, prepared);
  } finally {
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

async function checkArtifactMigration(
  database: SQL,
  mode: string,
  prepared: Awaited<ReturnType<typeof prepareArtifactMigration>>,
) {
  const collision = ["root", "revision", "request", "request-view"].includes(mode);
  const table = artifactCollisionTable(mode);
  if (collision)
    await database.unsafe(
      mode === "request-view"
        ? `CREATE VIEW ${table} AS SELECT 1 AS invalid`
        : `CREATE TABLE ${table} (invalid text)`,
    );
  const catalog = new Catalog(database);
  const failure = await catalog.initialize().then(
    () => null,
    (error: unknown) => error,
  );
  const attempted = await artifactMigrationFacts(database);
  const tables = await artifactMigrationTables(database);
  if (collision)
    await database.unsafe(`DROP ${mode === "request-view" ? "VIEW" : "TABLE"} ${table}`);
  await catalog.initialize();
  await catalog.initialize();
  const after = await artifactMigrationFacts(database);
  const read = await catalog.get(prepared.owner, { id: prepared.original.id });
  return {
    failure,
    rollback: !collision || isDeepStrictEqual(attempted, prepared.before),
    partialTables: collision
      ? tables
          .filter((row) => !prepared.tables.some((saved) => saved.table_name === row.table_name))
          .map((row) => row.table_name)
      : [],
    retained: isDeepStrictEqual(read, prepared.original),
    unchangedRecords: isDeepStrictEqual(after.records, prepared.before.records),
    unchangedHistory: isDeepStrictEqual(
      after.history.slice(0, prepared.before.history.length),
      prepared.before.history,
    ),
    versions: after.history.map((row) => row.version),
  };
}

function artifactCollisionTable(mode: string): string {
  if (mode === "root") return "titan_artifact_root";
  if (["request", "request-view"].includes(mode)) return "titan_artifact_root_request";
  return "titan_artifact_revision";
}

async function artifactMigrationTables(database: SQL) {
  return DatabaseTableRowsSchema.parse(
    await database.unsafe(
      "SELECT table_name FROM information_schema.tables WHERE table_schema=current_schema() AND table_name LIKE 'titan_artifact%' ORDER BY table_name",
    ),
  );
}
