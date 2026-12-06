import { expect, test } from "bun:test";
import {
  newPerson,
  peopleBinding,
  removePersonBinding,
  withPeople,
} from "../../factories/people.ts";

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
