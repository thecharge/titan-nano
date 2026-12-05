import { createHash } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { Catalog } from "@titan/catalog";
import { CatalogSql, DatabaseChanges, DatabaseSchema } from "@titan/constants";
import {
  DatabaseMigrationRowsSchema,
  DatabaseTableRowsSchema,
  DatabaseTimeoutRowsSchema,
} from "@titan/types";
import { SQL } from "bun";
import { FixtureDatabase, newOwner, skill } from "./catalog.ts";

export async function isolatedMigration(mode: string) {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_migration_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    if (mode === "failure") await database.unsafe("CREATE TABLE titan_run (invalid text)");
    const catalog = new Catalog(database);
    const failed = await catalog.initialize().then(
      () => false,
      () => true,
    );
    const tables = DatabaseTableRowsSchema.parse(
      await database.unsafe(
        "SELECT table_name FROM information_schema.tables WHERE table_schema=$1 ORDER BY table_name",
        [schema],
      ),
    );
    if (mode === "failure") await database.unsafe("DROP TABLE titan_run");
    await catalog.initialize();
    await catalog.initialize();
    const migrations = DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    );
    const recovered = DatabaseTableRowsSchema.parse(
      await database.unsafe(
        "SELECT table_name FROM information_schema.tables WHERE table_schema=$1 ORDER BY table_name",
        [schema],
      ),
    );
    return {
      failed,
      migrations,
      tables: tables.map((row) => row.table_name),
      recovered: recovered.map((row) => row.table_name),
    };
  } finally {
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

export async function blockedMigration(mode: string) {
  const blocker = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_migration_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    const before = DatabaseTimeoutRowsSchema.parse(
      await database.unsafe(
        "SELECT current_setting('lock_timeout') AS lock_timeout, current_setting('statement_timeout') AS statement_timeout",
      ),
    );
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    if (mode === "table" || mode === "current") {
      if (mode === "table") await database.unsafe(DatabaseSchema);
      else await new Catalog(database).initialize();
      await blocker.unsafe("BEGIN");
      await blocker.unsafe(`LOCK TABLE "${schema}".titan_catalog IN ACCESS EXCLUSIVE MODE`);
    } else {
      await blocker.unsafe("SELECT pg_advisory_lock(hashtextextended('titan-schema-v2', 0))");
    }
    const started = performance.now();
    const failure = await new Catalog(database).initialize().then(
      () => null,
      (error: unknown) => error,
    );
    const elapsed = performance.now() - started;
    await blocker.close();
    await new Catalog(database).initialize();
    const after = DatabaseTimeoutRowsSchema.parse(
      await database.unsafe(
        "SELECT current_setting('lock_timeout') AS lock_timeout, current_setting('statement_timeout') AS statement_timeout",
      ),
    );
    return { failure, elapsed, before, after };
  } finally {
    await blocker.close();
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

export async function changedMigrationHistory(mode: string) {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_migration_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    const catalog = new Catalog(database);
    await catalog.initialize();
    await database.unsafe(migrationHistoryChange(mode));
    const before = DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    );
    const failure = await catalog.initialize().then(
      () => null,
      (error: unknown) => error,
    );
    const after = DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    );
    return { failure, before, after };
  } finally {
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

function migrationHistoryChange(mode: string): string {
  if (mode === "current" || mode === "repeat") return "SELECT 1";
  if (mode === "gap")
    return "UPDATE titan_schema_migration SET version=version+1000; UPDATE titan_schema_migration SET version=version-999";
  if (mode === "future")
    return `INSERT INTO titan_schema_migration(version,digest) VALUES (${DatabaseChanges.length + 1},repeat('0',64))`;
  return "UPDATE titan_schema_migration SET digest=repeat('0',64) WHERE version=2";
}

export async function upgradeWriterMigration() {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_migration_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    await database.unsafe(CatalogSql.migrationSchema);
    for (const [index, source] of DatabaseChanges.slice(0, 6).entries()) {
      await database.unsafe(source);
      await database.unsafe(CatalogSql.migrationSave, [
        index + 1,
        createHash("sha256").update(JSON.stringify(source)).digest("hex"),
      ]);
    }
    const identity = newOwner();
    const catalog = new Catalog(database);
    await database.unsafe(FixtureDatabase.workspace, [identity.workspaceId]);
    await database.unsafe(FixtureDatabase.membership, [
      identity.workspaceId,
      identity.identityId,
      "owner",
    ]);
    const original = await catalog.create(identity, { requestKey: "old-skill", content: skill() });
    const storedBefore = await database.unsafe(
      "SELECT digest,content::text FROM titan_catalog_revision WHERE workspace_id=$1 AND entry_id=$2 ORDER BY revision",
      [identity.workspaceId, original.id],
    );
    const before = DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    );
    await catalog.initialize();
    await catalog.initialize();
    const after = DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    );
    const read = await catalog.get(identity, { id: original.id });
    const storedAfter = await database.unsafe(
      "SELECT digest,content::text FROM titan_catalog_revision WHERE workspace_id=$1 AND entry_id=$2 ORDER BY revision",
      [identity.workspaceId, original.id],
    );
    return {
      preservedMigrations: JSON.stringify(before) === JSON.stringify(after.slice(0, 6)),
      preservedRecord:
        isDeepStrictEqual(original, read) && isDeepStrictEqual(storedBefore, storedAfter),
      versions: after.map((row) => row.version),
      absentWriterDefault: read.content.access?.writers === undefined,
    };
  } finally {
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

export async function installedMigrationHistory() {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  try {
    return DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    );
  } finally {
    await database.close();
  }
}
