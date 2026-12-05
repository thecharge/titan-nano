import { SQL } from "bun";
import { FixtureDatabase } from "./catalog.ts";

const workspaceDeletes = [
  "DELETE FROM titan_subject_binding WHERE workspace_id=$1",
  "DELETE FROM titan_person_revision WHERE workspace_id=$1",
  "DELETE FROM titan_request_window WHERE workspace_id=$1",
  "DELETE FROM titan_access_bootstrap WHERE workspace_id=$1",
  "DELETE FROM titan_access_revision WHERE workspace_id=$1",
  "DELETE FROM titan_person_request WHERE workspace_id=$1",
  "DELETE FROM titan_settings_revision WHERE workspace_id=$1",
  "DELETE FROM titan_run_request WHERE workspace_id=$1",
  "DELETE FROM titan_run WHERE workspace_id=$1",
  "DELETE FROM titan_request WHERE workspace_id=$1",
  "DELETE FROM titan_event WHERE workspace_id=$1",
  "DELETE FROM titan_catalog_revision WHERE workspace_id=$1",
  "DELETE FROM titan_catalog WHERE workspace_id=$1",
  "DELETE FROM titan_telemetry WHERE workspace_id=$1",
  "DELETE FROM titan_membership WHERE workspace_id=$1",
  "DELETE FROM titan_workspace WHERE id=$1",
] as const;

export async function removeFixtureWorkspace(workspaceId: string): Promise<void> {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  try {
    await database.begin(async (transaction) => {
      await transaction.unsafe("SET LOCAL lock_timeout='5s'; SET LOCAL statement_timeout='5s'");
      for (const statement of workspaceDeletes) await transaction.unsafe(statement, [workspaceId]);
    });
  } finally {
    await database.close();
  }
}

export async function closeFixtureResources(
  work: readonly (() => Promise<unknown>)[],
): Promise<void> {
  const failures: unknown[] = [];
  for (const step of work) await closeResource(step, failures);
  if (failures.length) throw new AggregateError(failures, "Fixture cleanup failed.");
}

export async function fixtureWorkspaceExists(workspaceId: string): Promise<boolean> {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  try {
    const rows = await database.unsafe(
      "SELECT count(*)::integer AS count FROM titan_workspace WHERE id=$1",
      [workspaceId],
    );
    return rows[0]?.count !== 0;
  } finally {
    await database.close();
  }
}

export async function stopFixtureProcess(
  child: ReturnType<typeof Bun.spawn> | undefined,
): Promise<void> {
  child?.kill("SIGTERM");
  await child?.exited;
}

async function closeResource(work: () => Promise<unknown>, failures: unknown[]): Promise<void> {
  try {
    await work();
  } catch (error) {
    failures.push(error);
  }
}
