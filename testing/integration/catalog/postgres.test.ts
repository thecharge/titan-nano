import { afterAll, beforeAll, expect, test } from "bun:test";
import { Catalog } from "@titan/catalog";
import { AccessRole, CatalogState, ErrorCode } from "@titan/constants";
import { SQL } from "bun";
import { FixtureDatabase, newOwner, skill, validContents } from "../../factories/catalog.ts";
import { catalogHelpers } from "../../factories/postgres.ts";

const database = new SQL(FixtureDatabase.url, { max: 2, connectionTimeout: 5 });
const catalog = new Catalog(database);
const { member, prepare, rejectedMember } = catalogHelpers(database, catalog);

beforeAll(async () => {
  await catalog.initialize();
});

afterAll(async () => {
  await database.close();
});

test.each(validContents)("persists and retains catalog history: $kind", async (content) => {
  const identity = newOwner();
  await member(identity);
  const original = await catalog.create(identity, {
    requestKey: "create",
    content: await prepare(content, identity),
  });
  expect(await catalog.get(identity, { id: original.id })).toEqual(original);
  const updated = await catalog.update(identity, {
    id: original.id,
    expectedRevision: 1,
    requestKey: "update",
    content: { ...original.content, title: "Changed title" },
  });
  expect(updated.revision).toBe(2);
  expect(await catalog.get(identity, { id: original.id, revision: 1 })).toEqual(original);
  expect((await catalog.list(identity, { kind: content.kind, search: "Changed" })).length).toBe(1);
  const retired = await catalog.delete(identity, {
    id: original.id,
    expectedRevision: 2,
    requestKey: "delete",
  });
  expect(retired.state).toBe(CatalogState.retired);
  expect(await catalog.list(identity, { kind: content.kind })).toEqual([]);
  expect((await catalog.get(identity, { id: original.id, revision: 1 })).content).toEqual(
    original.content,
  );
});

test.each(["retry-one", "retry-two"])(
  "replays identical writes without extra events: %s",
  async (requestKey) => {
    const identity = newOwner();
    await member(identity);
    const request = { requestKey, content: skill() };
    const first = await catalog.create(identity, request);
    expect(await catalog.create(identity, request)).toEqual(first);
    const rows = await database.unsafe(FixtureDatabase.countEvents, [identity.workspaceId]);
    expect(rows[0].count).toBe(1);
  },
);

test.each(["changed-one", "changed-two"])(
  "rejects changed payloads under a used request key: %s",
  async (requestKey) => {
    const identity = newOwner();
    await member(identity);
    await catalog.create(identity, { requestKey, content: skill() });
    await expect(
      catalog.create(identity, { requestKey, content: { ...skill(), title: "Other" } }),
    ).rejects.toMatchObject({ code: ErrorCode.conflict });
  },
);

test.each([AccessRole.owner, AccessRole.editor])(
  "allows authorized authoring: %s",
  async (role) => {
    const identity = newOwner();
    await member(identity, role);
    expect(
      (await catalog.create(identity, { requestKey: "create", content: skill() })).revision,
    ).toBe(1);
  },
);

test.each([AccessRole.reader, "revoked"])("rejects unauthorized authoring: %s", async (role) => {
  const identity = newOwner();
  await rejectedMember(identity, role);
  await expect(
    catalog.create(identity, { requestKey: "create", content: skill() }),
  ).rejects.toMatchObject({ code: ErrorCode.denied });
});

test.each([1, 2])("hides foreign records and rejects stale revisions: %s", async (suffix) => {
  const identity = newOwner();
  const foreign = newOwner();
  await member(identity);
  await member(foreign);
  const entry = await catalog.create(identity, { requestKey: "create", content: skill() });
  await expect(catalog.get(foreign, { id: entry.id })).rejects.toMatchObject({
    code: ErrorCode.missing,
  });
  await expect(
    catalog.update(identity, {
      id: entry.id,
      expectedRevision: 2 + suffix,
      requestKey: "stale",
      content: skill(),
    }),
  ).rejects.toMatchObject({ code: ErrorCode.conflict });
  expect((await catalog.get(identity, { id: entry.id })).revision).toBe(1);
});

test.each(["First installation", "Second installation"])(
  "initializes and reopens its configured owner: %s",
  async (name) => {
    const identity = newOwner();
    await catalog.initializeOwner(identity, name);
    await catalog.initializeOwner(identity, name);
    expect(
      (await catalog.create(identity, { requestKey: "create", content: skill() })).revision,
    ).toBe(1);
  },
);

test.each([AccessRole.editor, AccessRole.reader])(
  "refuses ownership takeover during startup: %s",
  async (role) => {
    const identity = newOwner();
    await member(identity, role);
    await expect(catalog.initializeOwner(identity, "Existing workspace")).rejects.toMatchObject({
      code: ErrorCode.denied,
    });
  },
);

test.each(["First missing dependency", "Second missing dependency"])(
  "rejects unresolved pinned dependencies atomically: %s",
  async (title) => {
    const identity = newOwner();
    await member(identity);
    await expect(
      catalog.create(identity, {
        requestKey: "missing",
        content: {
          kind: "persona",
          title,
          objective: "Review evidence.",
          skills: [{ id: crypto.randomUUID(), revision: 1 }],
        },
      }),
    ).rejects.toMatchObject({ code: ErrorCode.dependencies });
    expect(await catalog.list(identity, {})).toEqual([]);
  },
);

test.each(["First private claim", "Second private claim"])(
  "isolates user knowledge within a shared workspace: %s",
  async (title) => {
    const identity = newOwner();
    await member(identity);
    const peer = { workspaceId: identity.workspaceId, identityId: crypto.randomUUID() };
    await database.unsafe(FixtureDatabase.membership, [
      peer.workspaceId,
      peer.identityId,
      "reader",
    ]);
    const entry = await catalog.create(identity, {
      requestKey: "private",
      content: {
        kind: "knowledge",
        title,
        claim: "Private fixture claim.",
        scope: "user",
        ownerId: identity.identityId,
        projectId: null,
        sources: [],
        trust: "unassessed",
      },
    });
    await expect(catalog.get(peer, { id: entry.id })).rejects.toMatchObject({
      code: ErrorCode.missing,
    });
    expect(await catalog.list(peer, { search: title })).toEqual([]);
  },
);
