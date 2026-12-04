import { Catalog, CatalogError } from "@titan/catalog";
import type { Identity } from "@titan/types";
import { SQL } from "bun";
import { FixtureDatabase, newOwner } from "./catalog.ts";

import { newPerson } from "./people-input.ts";

export * from "./people-input.ts";

export async function withPeople<T>(
  work: (catalog: Catalog, identity: Identity, database: SQL, schema: string) => Promise<T>,
): Promise<T> {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const schema = `titan_people_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    await database.unsafe(`CREATE SCHEMA "${schema}"`);
    await database.unsafe(`SET search_path TO "${schema}"`);
    const catalog = new Catalog(database);
    await catalog.initialize();
    const identity = newOwner();
    await catalog.initializeOwner(identity, "People test");
    return await work(catalog, identity, database, schema);
  } finally {
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
    await database.close();
  }
}

export async function deniedPeople(mode: string, operation: string) {
  return withPeople(async (catalog, owner) => {
    const member = await catalog.people.update(owner, {
      ...newPerson(mode === "revoked" ? "owner" : mode),
      active: mode !== "revoked",
    });
    const identity = { workspaceId: owner.workspaceId, identityId: member.identityId };
    if (operation === "read")
      return catalog.people.read(identity, { identityId: owner.identityId });
    if (operation === "list") return catalog.people.list(identity, {});
    if (operation === "history")
      return catalog.people.history(identity, { identityId: owner.identityId });
    if (operation === "events") return catalog.people.events(identity, { topic: "people" });
    if (operation === "me") return catalog.people.me(identity);
    return catalog.people.update(identity, newPerson());
  });
}

export const deniedPeopleCases = [
  { role: "reader", operation: "read" },
  { role: "reader", operation: "list" },
  { role: "reader", operation: "history" },
  { role: "reader", operation: "events" },
  { role: "reader", operation: "update" },
  { role: "editor", operation: "read" },
  { role: "editor", operation: "list" },
  { role: "editor", operation: "history" },
  { role: "editor", operation: "events" },
  { role: "editor", operation: "update" },
  { role: "revoked", operation: "read" },
  { role: "revoked", operation: "list" },
  { role: "revoked", operation: "history" },
  { role: "revoked", operation: "events" },
  { role: "revoked", operation: "update" },
  { role: "revoked", operation: "me" },
];

export async function racingOwners(mode: string) {
  return withPeople(async (catalog, owner, _database, schema) => {
    const second = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
    try {
      await second.unsafe(`SET search_path TO "${schema}"`);
      const other = await catalog.people.update(owner, newPerson("owner"));
      const peer = { workspaceId: owner.workspaceId, identityId: other.identityId };
      const left = catalog.people
        .update(owner, {
          ...newPerson("reader", mode === "self" ? owner.identityId : other.identityId),
          expectedRevision: mode === "self" ? 0 : 1,
          active: false,
        })
        .then(() => "changed", personError);
      const right = new Catalog(second).people
        .update(peer, {
          ...newPerson("reader", mode === "self" ? other.identityId : owner.identityId),
          expectedRevision: mode === "self" ? 1 : 0,
          active: false,
        })
        .then(() => "changed", personError);
      const results = [await left, await right];
      const retained = await catalog.people.me(owner).then(
        () => owner,
        () => peer,
      );
      const people = await catalog.people.list(retained, {});
      return {
        results,
        owners: people.filter((person) => person.active && person.role === "owner").length,
      };
    } finally {
      await second.close();
    }
  });
}

function personError(error: unknown): string {
  return error instanceof CatalogError ? error.code : "unexpected";
}

export async function removePersonBinding(
  catalog: Catalog,
  owner: Identity,
  memberId: string,
  mode: string,
) {
  if (mode === "removed")
    await catalog.people.update(owner, { ...newPerson("reader", memberId), expectedRevision: 1 });
}
