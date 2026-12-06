import { expect, test } from "bun:test";
import { provedAccessChange, savedAccessChange } from "../../factories/access-changes.ts";

test.each(["first", "repeat"])("keeps the original access change on %s", async (mode) => {
  expect(await savedAccessChange(mode)).toEqual({
    revision: 1,
    policy: { mode: "local" },
    ownerSubject: null,
  });
});

test.each(["changed-retry", "stale-revision"])(
  "refuses an unsafe saved access change: %s",
  async (mode) => {
    await expect(savedAccessChange(mode)).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
  },
);

test.each(["current", "longer"])(
  "enables account access with a current owner proof: %s",
  async (mode) => {
    expect(await provedAccessChange(mode)).toMatchObject({
      revision: 1,
      policy: { mode: "jwt" },
      ownerSubject: "owner-account",
    });
  },
);

test.each(["missing", "issuer", "expired", "unbound"])(
  "refuses an invalid owner proof: %s",
  async (mode) => {
    await expect(provedAccessChange(mode)).rejects.toMatchObject({ code: "ACCESS_DENIED" });
  },
);
