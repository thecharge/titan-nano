import { Catalog, CatalogError } from "@titan/catalog";
import { CatalogResultSchema } from "@titan/types";
import { SQL } from "bun";
import { processId, waitingOn } from "./access-races.ts";
import { FixtureDatabase, skill } from "./catalog.ts";
import { withPeople } from "./people.ts";

function writerFailure(error: unknown) {
  if (!(error instanceof CatalogError)) throw error;
  return error.code;
}

export async function revokedWaitingWriter(label: string, retainReader: boolean, replay: boolean) {
  return withPeople(async (catalog, owner, database, schema) => {
    const peerDatabase = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    const control = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    const peer = { workspaceId: owner.workspaceId, identityId: crypto.randomUUID() };
    const key = crypto.randomUUID();
    let revoking: Promise<unknown> | undefined;
    let writing: Promise<unknown> | undefined;
    try {
      await peerDatabase.unsafe(`SET search_path TO "${schema}"`);
      await database.unsafe(FixtureDatabase.membership, [
        peer.workspaceId,
        peer.identityId,
        "editor",
      ]);
      const created = await catalog.create(owner, {
        requestKey: "create",
        content: {
          ...skill(),
          access: { projectId: null, readers: [], writers: [peer.identityId] },
        },
      });
      const peerCatalog = new Catalog(peerDatabase);
      const request = {
        id: created.id,
        expectedRevision: created.revision,
        requestKey: "write",
        content: { ...created.content, title: label },
      };
      const record = replay ? await peerCatalog.update(peer, request) : created;
      const ownerPid = await processId(database);
      const peerPid = await processId(peerDatabase);
      const controlPid = await processId(control);
      await control.unsafe("SELECT pg_advisory_lock(hashtextextended($1,112))", [key]);
      await database.unsafe(`CREATE FUNCTION pause_item_revoke() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN PERFORM pg_advisory_xact_lock(hashtextextended('${key}',112)); RETURN NEW; END $$;
        CREATE TRIGGER pause_item_revoke BEFORE UPDATE ON titan_catalog FOR EACH ROW EXECUTE FUNCTION pause_item_revoke()`);
      revoking = catalog.update(owner, {
        id: record.id,
        expectedRevision: record.revision,
        requestKey: "revoke",
        content: {
          ...record.content,
          access: { projectId: null, readers: retainReader ? [peer.identityId] : [], writers: [] },
        },
      });
      const revokePaused = await waitingOn(control, ownerPid, controlPid);
      writing = peerCatalog.update(peer, request).then(() => "unexpected-write", writerFailure);
      const writerWaited = await waitingOn(control, peerPid, ownerPid);
      await control.unsafe("SELECT pg_advisory_unlock(hashtextextended($1,112))", [key]);
      const revoked = CatalogResultSchema.shape.result.parse(await revoking);
      return { revokePaused, writerWaited, result: await writing, revision: revoked.revision };
    } finally {
      await control.unsafe("SELECT pg_advisory_unlock(hashtextextended($1,112))", [key]);
      await revoking;
      await writing;
      await peerDatabase.close();
      await control.close();
    }
  });
}
