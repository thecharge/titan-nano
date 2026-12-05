import { Catalog } from "@titan/catalog";
import { AccessRole } from "@titan/constants";
import type { CatalogContent, Database, Identity } from "@titan/types";
import { SQL } from "bun";
import { FixtureDatabase, skill } from "./catalog.ts";

function catalogHelpers(database: Database, catalog: Catalog) {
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

export function isolatedCatalogFixture() {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  const catalog = new Catalog(database);
  const schema = `titan_catalog_${crypto.randomUUID().replaceAll("-", "")}`;
  let closing: Promise<void> | undefined;
  return {
    database,
    catalog,
    schema,
    ...catalogHelpers(database, catalog),
    async initialize() {
      await database.unsafe(`CREATE SCHEMA "${schema}"`);
      await database.unsafe(`SET search_path TO "${schema}"`);
      await catalog.initialize();
    },
    close() {
      closing ??= closeCatalogFixture(database, schema);
      return closing;
    },
  };
}

async function closeCatalogFixture(database: SQL, schema: string): Promise<void> {
  try {
    await database.unsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  } finally {
    await database.close();
  }
}
