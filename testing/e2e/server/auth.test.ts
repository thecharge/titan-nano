import { expect, test } from "bun:test";
import { accountIssuer } from "../../factories/auth.ts";
import { accountBrowser } from "../../factories/browser-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { newPerson } from "../../factories/people-input.ts";
import { withPeopleServer } from "../../factories/people-server.ts";

let checked = 0;
test.each([1440, 390])(
  "authors sign-in rules and uses the account form at width %s",
  async (width) => {
    await withPeopleServer(async (catalog, owner, base) => {
      const issuer = await accountIssuer();
      await catalog.people.update(owner, {
        ...newPerson("owner", owner.identityId),
        bindings: [{ issuer: issuer.policy.issuer, subject: "owner-account" }],
      });
      const result = await accountBrowser(
        base,
        width,
        JSON.stringify(issuer.policy),
        await issuer.sign(),
      );
      expect(result).toMatchObject({
        errors: [],
        overflow: false,
        privateCookie: true,
        tokenExposed: false,
        local: "local",
      });
      expect(result.invalidRefused).toContain("Sign in with an active workspace account.");
      expect((await catalog.access.read(owner)).revision).toBe(2);
      checked++;
    });
  },
  20000,
);

test("stages the checked account sign-in guide", async () => {
  expect(checked).toBe(2);
  await stageGuide("account-sign-in", [
    "Desktop and narrow dashboard journeys enabled signed account tokens, checked the private cookie, signed out and in, and restored local mode.",
    "Both journeys refused an invalid token and checked page errors, token disclosure, and horizontal overflow.",
    "Hosted startup, identity-provider login redirects, and native client sign-in remain separate qualification work.",
  ]);
});
