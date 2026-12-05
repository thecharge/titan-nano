import { expect, test } from "bun:test";
import { newPerson, withPeople } from "../../factories/people.ts";

test.each(["revoke", "demote"])(
  "keeps an owner before legacy workspace bootstrap: %s",
  async (mode) => {
    await withPeople(async (catalog, owner, database) => {
      await database.unsafe("DELETE FROM titan_access_bootstrap WHERE workspace_id=$1", [
        owner.workspaceId,
      ]);
      await expect(
        catalog.people.update(owner, {
          ...newPerson(mode === "demote" ? "reader" : "owner", owner.identityId),
          active: mode !== "revoke",
        }),
      ).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
      expect(await catalog.people.me(owner)).toMatchObject({
        active: true,
        role: "owner",
        revision: 0,
      });
    });
  },
);

test.each(["reader", "editor"])("retains a legacy owner while adding a %s", async (role) => {
  await withPeople(async (catalog, owner, database) => {
    await database.unsafe("DELETE FROM titan_access_bootstrap WHERE workspace_id=$1", [
      owner.workspaceId,
    ]);
    const person = await catalog.people.update(owner, newPerson(role));
    expect(person.role).toBe(role);
    expect(await catalog.people.me(owner)).toMatchObject({
      active: true,
      role: "owner",
      revision: 0,
    });
    await catalog.initializeOwner(owner, "Legacy workspace bootstrap");
    expect((await catalog.access.read(owner)).policy.mode).toBe("local");
  });
});
