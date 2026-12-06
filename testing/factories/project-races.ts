import { Catalog, CatalogError } from "@titan/catalog";
import { SQL } from "bun";
import { FixtureDatabase } from "./catalog.ts";
import { newPerson, withPeople } from "./people.ts";
import { projectChange, projectRequest } from "./projects.ts";

async function outcome(work: Promise<unknown>): Promise<string> {
  return work.then(
    () => "changed",
    (error: unknown) => {
      if (!(error instanceof CatalogError)) throw error;
      return error.code;
    },
  );
}

export async function racingProjectOwners(mode: string) {
  return withPeople(async (catalog, owner, _database, schema) => {
    const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    try {
      await database.unsafe(`SET search_path TO "${schema}"`);
      const peer = await catalog.people.update(owner, newPerson("editor"));
      const actor = { workspaceId: owner.workspaceId, identityId: peer.identityId };
      const project = await catalog.projects.create(owner, projectRequest());
      const current = await catalog.projects.update(owner, {
        ...projectChange(project),
        members: [...project.members, { identityId: peer.identityId, role: "owner" }],
      });
      const left = outcome(
        catalog.projects.update(owner, {
          ...projectChange(current),
          members: [
            { identityId: mode === "self" ? peer.identityId : owner.identityId, role: "owner" },
          ],
        }),
      );
      const right = outcome(
        new Catalog(database).projects.update(actor, {
          ...projectChange(current),
          members: [
            { identityId: mode === "self" ? owner.identityId : peer.identityId, role: "owner" },
          ],
        }),
      );
      const results = [await left, await right];
      const stored = await catalog.projects
        .read(owner, { id: project.id })
        .catch((error: unknown) => {
          if (!(error instanceof CatalogError) || error.code !== "NOT_FOUND") throw error;
          return catalog.projects.read(actor, { id: project.id });
        });
      return {
        changed: results.filter((result) => result === "changed").length,
        refused: results.filter((result) => result !== "changed"),
        owners: stored.members.filter((member) => member.role === "owner").length,
        revision: stored.revision,
      };
    } finally {
      await database.close();
    }
  });
}

export async function racingProjectContexts(mode: string, same: boolean) {
  return withPeople(async (catalog, owner, _database, schema) => {
    const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    try {
      await database.unsafe(`SET search_path TO "${schema}"`);
      const project = await catalog.projects.create(owner, projectRequest());
      const contextId = crypto.randomUUID();
      const input = { projectId: mode === "private" ? null : project.id, expectedRevision: 0 };
      const left = outcome(
        catalog.projectContexts.select({ ...owner, contextId }, { ...input, requestKey: "left" }),
      );
      const right = outcome(
        new Catalog(database).projectContexts.select(
          { ...owner, contextId: same ? contextId : crypto.randomUUID() },
          { ...input, requestKey: "right" },
        ),
      );
      const results = [await left, await right];
      return {
        changed: results.filter((result) => result === "changed").length,
        refused: results.filter((result) => result !== "changed"),
        count: (await catalog.projectContexts.list(owner, {})).length,
      };
    } finally {
      await database.close();
    }
  });
}
