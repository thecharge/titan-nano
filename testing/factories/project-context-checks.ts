import { CatalogError } from "@titan/catalog";
import { withPeople } from "./people.ts";

export async function fullProjectContexts(mode: string) {
  return withPeople(async (catalog, owner, database) => {
    await database.unsafe(
      "INSERT INTO titan_project_context(workspace_id,identity_id,context_id,revision,project_id,active) SELECT $1::uuid,$2::uuid,gen_random_uuid(),1,NULL,true FROM generate_series(1,$3::integer)",
      [owner.workspaceId, owner.identityId, mode === "over" ? 129 : 128],
    );
    const records = await catalog.projectContexts.list(owner, { limit: 1 });
    const current = records[0];
    if (!current) throw new Error("Missing context fixture");
    if (mode === "release")
      await catalog.projectContexts.release(
        { ...owner, contextId: current.contextId },
        { requestKey: "release", expectedRevision: 1 },
      );
    const identity = {
      ...owner,
      contextId: mode === "reuse" ? current.contextId : crypto.randomUUID(),
    };
    return catalog.projectContexts.select(identity, {
      requestKey: "select",
      expectedRevision: mode === "reuse" ? 1 : 0,
      projectId: null,
    });
  });
}

export async function contextReplay(mode: string) {
  return withPeople(async (catalog, owner) => {
    const identity = { ...owner, contextId: crypto.randomUUID() };
    const input = { requestKey: "first", expectedRevision: 0, projectId: null };
    const first = await catalog.projectContexts.select(identity, input);
    if (mode === "release") {
      const request = { requestKey: "release", expectedRevision: 1 };
      const saved = await catalog.projectContexts.release(identity, request);
      return {
        equal:
          JSON.stringify(saved) ===
          JSON.stringify(await catalog.projectContexts.release(identity, request)),
        current: (await catalog.projectContexts.selection(identity)).revision,
      };
    }
    await catalog.projectContexts.release(identity, { requestKey: "release", expectedRevision: 1 });
    return {
      equal:
        JSON.stringify(first) ===
        JSON.stringify(await catalog.projectContexts.select(identity, input)),
      current: (await catalog.projectContexts.selection(identity)).revision,
    };
  });
}

export async function changedContextRequest(mode: string) {
  return withPeople(async (catalog, owner) => {
    const identity = { ...owner, contextId: crypto.randomUUID() };
    const input = { requestKey: "first", expectedRevision: 0, projectId: null };
    await catalog.projectContexts.select(identity, input);
    try {
      return await catalog.projectContexts.select(
        mode === "context" ? { ...identity, contextId: crypto.randomUUID() } : identity,
        { ...input, expectedRevision: mode === "revision" ? 1 : 0 },
      );
    } catch (error) {
      if (!(error instanceof CatalogError)) throw error;
      return {
        code: error.code,
        retained: (await catalog.projectContexts.selection(identity)).revision,
      };
    }
  });
}
