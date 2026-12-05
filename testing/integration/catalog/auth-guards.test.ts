import { expect, test } from "bun:test";
import { withAccounts } from "../../factories/auth.ts";
import { newPerson, withPeople } from "../../factories/people.ts";

test.each(["reader", "editor"])("keeps proved account access while adding a %s", async (role) => {
  await withAccounts(async (catalog, owner) => {
    expect((await catalog.people.update(owner, newPerson(role))).role).toBe(role);
    expect((await catalog.people.me(owner)).active).toBe(true);
  });
});

test.each(["revoke", "remove-account"])(
  "refuses to strand proved owner access: %s",
  async (mode) => {
    await withAccounts(async (catalog, owner, _base, issuer) => {
      await catalog.people.update(owner, {
        ...newPerson("owner"),
        bindings: [{ issuer: issuer.policy.issuer, subject: "unproven-owner" }],
      });
      await expect(
        catalog.people.update(owner, {
          ...newPerson("owner", owner.identityId),
          expectedRevision: 1,
          active: mode !== "revoke",
          bindings:
            mode === "remove-account"
              ? []
              : [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
        }),
      ).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
    });
  },
);

test.each(["revoke", "demote"])("refuses to strand local owner access: %s", async (mode) => {
  await withPeople(async (catalog, owner) => {
    await catalog.people.update(owner, newPerson("owner"));
    await expect(
      catalog.people.update(owner, {
        ...newPerson(mode === "demote" ? "reader" : "owner", owner.identityId),
        active: mode !== "revoke",
      }),
    ).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
  });
});
