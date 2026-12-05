import { expect, test } from "bun:test";
import {
  deniedPeople,
  deniedPeopleCases,
  newPerson,
  peopleBinding,
  peopleBindings,
  peopleRoles,
  racingOwners,
  removePersonBinding,
  withPeople,
} from "../../factories/people.ts";

test.each(peopleRoles)("saves a current member and repeatable change: %s", async (role) => {
  await withPeople(async (catalog, owner) => {
    const initial = await catalog.people.me(owner);
    expect(initial).toMatchObject({ revision: 0, role: "owner", active: true, bindings: [] });
    const request = newPerson(role);
    const member = await catalog.people.update(owner, request);
    expect(member).toMatchObject({
      identityId: request.identityId,
      name: request.name,
      role,
      active: true,
      revision: 1,
      workspaceId: owner.workspaceId,
    });
    expect(await catalog.people.update(owner, request)).toEqual(member);
    expect(await catalog.people.read(owner, { identityId: member.identityId })).toEqual(member);
    expect(
      await catalog.people.me({ workspaceId: owner.workspaceId, identityId: member.identityId }),
    ).toEqual(member);
    expect(await catalog.people.history(owner, { identityId: member.identityId })).toEqual([
      member,
    ]);
  });
});

test.each(deniedPeopleCases)(
  "refuses membership management: $role $operation",
  async ({ role, operation }) => {
    await expect(deniedPeople(role, operation)).rejects.toMatchObject({ code: "ACCESS_DENIED" });
  },
);

test.each(["read", "history"])("does not disclose a foreign identity: %s", async (operation) => {
  await expect(
    withPeople(async (catalog, owner) => {
      const input = { identityId: crypto.randomUUID() };
      return operation === "read"
        ? catalog.people.read(owner, input)
        : catalog.people.history(owner, input);
    }),
  ).rejects.toMatchObject({ code: "NOT_FOUND" });
});

test.each(["stale", "changed-key"])(
  "keeps the saved member on a conflicting change: %s",
  async (mode) => {
    await withPeople(async (catalog, owner) => {
      const request = newPerson();
      const member = await catalog.people.update(owner, request);
      const changed = {
        ...request,
        name: "Changed member",
        requestKey: mode === "stale" ? crypto.randomUUID() : request.requestKey,
      };
      await expect(catalog.people.update(owner, changed)).rejects.toMatchObject({
        code: "REVISION_CONFLICT",
      });
      expect(await catalog.people.read(owner, { identityId: member.identityId })).toEqual(member);
    });
  },
);

test.each(["revoke", "demote"])("keeps the last active owner: %s", async (mode) => {
  await withPeople(async (catalog, owner) => {
    const request = {
      ...newPerson(mode === "demote" ? "reader" : "owner", owner.identityId),
      active: mode !== "revoke",
    };
    await expect(catalog.people.update(owner, request)).rejects.toMatchObject({
      code: "REVISION_CONFLICT",
    });
    expect(await catalog.people.me(owner)).toMatchObject({
      role: "owner",
      active: true,
      revision: 0,
    });
  });
});

test.each(peopleBindings)("resolves a bound opaque subject: $issuer", async (binding) => {
  await withPeople(async (catalog, owner) => {
    const member = await catalog.people.update(owner, { ...newPerson(), bindings: [binding] });
    expect(await catalog.people.resolve(owner.workspaceId, binding)).toEqual({
      workspaceId: owner.workspaceId,
      identityId: member.identityId,
    });
    await expect(catalog.people.resolve(crypto.randomUUID(), binding)).rejects.toMatchObject({
      code: "ACCESS_DENIED",
    });
  });
});

test.each(["removed", "revoked"])("refuses a stale subject binding: %s", async (mode) => {
  await withPeople(async (catalog, owner) => {
    const binding = peopleBinding;
    const member = await catalog.people.update(owner, { ...newPerson(), bindings: [binding] });
    await catalog.people.update(owner, {
      ...newPerson("reader", member.identityId),
      expectedRevision: member.revision,
      active: mode !== "revoked",
      bindings: mode === "removed" ? [] : [binding],
    });
    await expect(catalog.people.resolve(owner.workspaceId, binding)).rejects.toMatchObject({
      code: "ACCESS_DENIED",
    });
  });
});

test.each(["active", "removed"])("prevents silent account transfer: %s", async (mode) => {
  await withPeople(async (catalog, owner) => {
    const binding = peopleBinding;
    const member = await catalog.people.update(owner, { ...newPerson(), bindings: [binding] });
    await removePersonBinding(catalog, owner, member.identityId, mode);
    const other = newPerson();
    await expect(
      catalog.people.update(owner, { ...other, bindings: [binding] }),
    ).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
    await expect(
      catalog.people.read(owner, { identityId: other.identityId }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

test.each([1, 2])("pages current members and saved history: %s", async (limit) => {
  await withPeople(async (catalog, owner) => {
    const member = await catalog.people.update(owner, newPerson());
    await catalog.people.update(owner, {
      ...newPerson("editor", member.identityId),
      expectedRevision: 1,
    });
    const first = await catalog.people.list(owner, { limit: 1 });
    const next = await catalog.people.list(owner, { after: first[0]?.identityId, limit: 1 });
    expect([...first, ...next].map((person) => person.identityId).sort()).toEqual(
      [owner.identityId, member.identityId].sort(),
    );
    const history = await catalog.people.history(owner, { identityId: member.identityId, limit });
    expect(history).toHaveLength(limit);
    expect(history[0]?.revision).toBe(2);
    expect(
      (await catalog.people.history(owner, { identityId: member.identityId, before: 2 }))[0]
        ?.revision,
    ).toBe(1);
    const events = await catalog.people.events(owner, { topic: "people" });
    expect(events.events.map((event) => event.action)).toEqual(["people.update", "people.update"]);
    expect(
      (await catalog.people.events(owner, { topic: "people", after: events.cursor })).events,
    ).toEqual([]);
  });
});

test.each(["self", "other"])("keeps one owner during competing changes: %s", async (mode) => {
  const result = await racingOwners(mode);
  expect(result.owners).toBe(1);
  expect(result.results.filter((outcome) => outcome === "changed")).toHaveLength(1);
  expect(["REVISION_CONFLICT", "ACCESS_DENIED"]).toContain(
    result.results.find((outcome) => outcome !== "changed") ?? "missing",
  );
});

test.each(["revoke", "demote"])("refuses an unreachable local owner handover: %s", async (mode) => {
  await withPeople(async (catalog, owner) => {
    await catalog.people.update(owner, newPerson("owner"));
    await expect(
      catalog.people.update(owner, {
        ...newPerson(mode === "demote" ? "reader" : "owner", owner.identityId),
        active: mode !== "revoke",
      }),
    ).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
    expect(await catalog.people.me(owner)).toMatchObject({
      role: "owner",
      active: true,
      revision: 0,
    });
  });
});
