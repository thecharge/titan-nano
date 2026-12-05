import { Catalog } from "@titan/catalog";
import { serveLocal } from "@titan/server";
import { Telemetry } from "@titan/telemetry";
import { type AccessState, DatabaseProcessRowsSchema, DatabaseWaitRowsSchema } from "@titan/types";
import { SQL } from "bun";
import { accountPost } from "./auth.ts";
import { FixtureDatabase } from "./catalog.ts";
import { withPeople } from "./people.ts";

export async function waitingOn(database: SQL, blocked: number, blocker: number) {
  for (let attempt = 0; attempt < 100; attempt++) {
    const rows = DatabaseWaitRowsSchema.parse(
      await database.unsafe("SELECT $2::integer=ANY(pg_blocking_pids($1::integer)) AS blocked", [
        blocked,
        blocker,
      ]),
    );
    if (rows[0]?.blocked) return true;
    await Bun.sleep(10);
  }
  return false;
}

export async function processId(database: SQL) {
  const rows = DatabaseProcessRowsSchema.parse(
    await database.unsafe("SELECT pg_backend_pid() AS pid"),
  );
  const row = rows[0];
  if (!row) throw new Error("Missing database process");
  return row.pid;
}

export async function activeWriteBlocksAccessChange() {
  return withPeople(async (catalog, owner, database, schema) => {
    const peerDatabase = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    const control = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    const key = crypto.randomUUID();
    let writing: Promise<Response> | undefined;
    let changing: Promise<AccessState | null> | undefined;
    try {
      await peerDatabase.unsafe(`SET search_path TO "${schema}"`);
      const peer = new Catalog(peerDatabase);
      const writerPid = await processId(database);
      const changePid = await processId(peerDatabase);
      const controlPid = await processId(control);
      await control.unsafe("SELECT pg_advisory_lock(hashtextextended($1,111))", [key]);
      await database.unsafe(`CREATE FUNCTION pause_write() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('${key}',111)); RETURN NEW; END $$;
        CREATE TRIGGER pause_write BEFORE INSERT ON titan_catalog FOR EACH ROW EXECUTE FUNCTION pause_write()`);
      writing = accountPost(server.url, "catalog.create", {
        requestKey: crypto.randomUUID(),
        content: {
          kind: "skill",
          title: "Concurrent access write",
          instructions: "Check access.",
          dependencies: [],
        },
      });
      const writePaused = await waitingOn(control, writerPid, controlPid);
      changing = peer.access
        .update(owner, {
          expectedRevision: 0,
          requestKey: crypto.randomUUID(),
          policy: { mode: "local" },
        })
        .catch(() => null);
      const changeWaited = await waitingOn(control, changePid, writerPid);
      await control.unsafe("SELECT pg_advisory_unlock(hashtextextended($1,111))", [key]);
      const response = await writing;
      const change = await changing;
      return { writePaused, changeWaited, status: response.status, revision: change?.revision };
    } finally {
      await control.unsafe("SELECT pg_advisory_unlock(hashtextextended($1,111))", [key]);
      await writing?.catch(() => undefined);
      await changing;
      await server.stop(true);
      await telemetry.shutdown();
      await peerDatabase.close();
      await control.close();
    }
  });
}

export async function blockedAccessRead(label: string) {
  return withPeople(async (catalog, owner, database, schema) => {
    const peer = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    try {
      await peer.unsafe(`SET search_path TO "${schema}"`);
      const failed = await peer.begin(async (transaction) => {
        await transaction.unsafe("LOCK TABLE titan_access_revision IN ACCESS EXCLUSIVE MODE");
        const started = performance.now();
        const response = await fetch(new URL("/about", server.url));
        return {
          status: response.status,
          body: await response.json(),
          elapsed: performance.now() - started,
          label,
        };
      });
      const recovered = await fetch(new URL("/about", server.url));
      return { ...failed, recovered: recovered.status };
    } finally {
      await server.stop(true);
      await telemetry.shutdown();
      await peer.close();
    }
  });
}
