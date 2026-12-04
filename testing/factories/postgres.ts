import type { Catalog } from "@titan/catalog";
import { AccessRole } from "@titan/constants";
import type { CatalogContent, Database, Identity } from "@titan/types";
import { FixtureDatabase, skill } from "./catalog.ts";

export function catalogHelpers(database: Database, catalog: Catalog) {
  return {
    member: (identity: Identity, role: string = AccessRole.owner) =>
      member(database, identity, role),
    prepare: (content: CatalogContent, identity: Identity) => prepare(catalog, content, identity),
    rejectedMember: (identity: Identity, role: string) => rejectedMember(database, identity, role),
  };
}

async function member(database: Database, identity: Identity, role: string): Promise<void> {
  await database.unsafe(FixtureDatabase.workspace, [identity.workspaceId]);
  await database.unsafe(FixtureDatabase.membership, [
    identity.workspaceId,
    identity.identityId,
    role,
  ]);
}

function owned(content: CatalogContent, identity: Identity): CatalogContent {
  if (content.kind !== "knowledge") return content;
  return { ...content, ownerId: identity.identityId };
}

async function prepare(
  catalog: Catalog,
  content: CatalogContent,
  identity: Identity,
): Promise<CatalogContent> {
  if (content.kind !== "workflow") return owned(content, identity);
  const dependency = await catalog.create(identity, { requestKey: "dependency", content: skill() });
  return {
    ...content,
    steps: content.steps.map((step) => ({ ...step, skill: { id: dependency.id, revision: 1 } })),
  };
}

async function rejectedMember(database: Database, identity: Identity, role: string): Promise<void> {
  await member(database, identity, role === "revoked" ? AccessRole.owner : role);
  if (role === "revoked")
    await database.unsafe(FixtureDatabase.revoke, [identity.workspaceId, identity.identityId]);
}
