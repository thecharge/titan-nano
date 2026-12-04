import { join } from "node:path";
import { Catalog } from "@titan/catalog";
import {
  DatabaseActivityRowsSchema,
  DatabaseMigrationRowsSchema,
  DatabaseTableRowsSchema,
} from "@titan/types";
import { SQL } from "bun";
import { FixtureDatabase } from "./catalog.ts";
import { workspaceRoot } from "./paths.ts";

async function migrationWait(database: SQL, name: string, blocked: boolean) {
  const deadline = performance.now() + 3000;
  while (performance.now() < deadline) {
    const activity = DatabaseActivityRowsSchema.parse(
      await database.unsafe(
        "SELECT wait_event_type FROM pg_stat_activity WHERE application_name=$1 AND ($2=false OR query LIKE '%CREATE TABLE IF NOT EXISTS titan_workspace%')",
        [name, blocked],
      ),
    );
    if (blocked ? activity.some((row) => row.wait_event_type === "Lock") : !activity.length) return;
    await Bun.sleep(20);
  }
  throw new Error("Migration process did not reach the checked database state.");
}

export async function migrationProcess(mode: string) {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const blocker = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_migration_${crypto.randomUUID().replaceAll("-", "")}`;
  const interrupted = mode === "SIGKILL" || mode === "SIGTERM";
  let child: ReturnType<typeof Bun.spawn> | undefined;
  try {
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    if (mode === "repeat") await new Catalog(database).initialize();
    if (interrupted) await blockMigration(blocker, schema);
    const source = `import {Catalog} from '@titan/catalog';import {SQL} from 'bun';const db=new SQL(${JSON.stringify(FixtureDatabase.url)},{max:1});try{await db.unsafe(${JSON.stringify(`SET search_path TO "${schema}"`)});await db.unsafe(${JSON.stringify(`SET application_name TO '${schema}'`)});await new Catalog(db).initialize();}finally{await db.close();}`;
    child = Bun.spawn([process.execPath, "-e", source], {
      cwd: join(workspaceRoot, "testing"),
      stdout: "ignore",
      stderr: "ignore",
      timeout: 10000,
    });
    if (interrupted) {
      await migrationWait(database, schema, true);
      child.kill(mode === "SIGKILL" ? "SIGKILL" : "SIGTERM");
    }
    const code = await child.exited;
    await blocker.close();
    await migrationWait(database, schema, false);
    const tables = DatabaseTableRowsSchema.parse(
      await database.unsafe(
        "SELECT table_name FROM information_schema.tables WHERE table_schema=$1 ORDER BY table_name",
        [schema],
      ),
    );
    if (interrupted) await database.unsafe("DROP TABLE titan_catalog");
    await new Catalog(database).initialize();
    const migrations = DatabaseMigrationRowsSchema.parse(
      await database.unsafe("SELECT version,digest FROM titan_schema_migration ORDER BY version"),
    );
    return { code, tables: tables.map((row) => row.table_name), migrations };
  } finally {
    if (child?.exitCode === null) child.kill("SIGKILL");
    await child?.exited;
    await blocker.close();
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

async function blockMigration(database: SQL, schema: string) {
  await database.unsafe(`CREATE TABLE "${schema}".titan_catalog (
    workspace_id uuid NOT NULL,id uuid NOT NULL,kind text NOT NULL,
    revision integer NOT NULL,retired boolean NOT NULL DEFAULT false,
    PRIMARY KEY (workspace_id,id))`);
  await database.unsafe("BEGIN");
  await database.unsafe(`LOCK TABLE "${schema}".titan_catalog IN ACCESS EXCLUSIVE MODE`);
}
