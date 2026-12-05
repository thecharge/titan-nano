import { expect, test } from "bun:test";
import { peopleBrowser } from "../../factories/browser-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { newPerson } from "../../factories/people.ts";
import { withPeopleServer } from "../../factories/people-server.ts";
import { api } from "../../factories/server.ts";

let browsers = 0;

test.each([false, true])(
  "authors members in the dashboard: narrow=%s",
  async (narrow) => {
    await withPeopleServer(async (catalog, owner, base) => {
      const result = await peopleBrowser(base, narrow);
      expect(result.errors).toEqual([]);
      expect(result.overflow).toBe(false);
      expect(result.created).toContain("Shared review member");
      expect(result.created).toContain("editor. Active. Version 1.");
      expect(result.updated).toContain("reader. Access removed. Version 2.");
      expect(result.updated).toContain("Saved member version 1");
      const current = await catalog.people.read(owner, { identityId: result.id });
      expect(current).toMatchObject({ role: "reader", active: false, revision: 2 });
      browsers++;
    });
  },
  20000,
);

test.each(["reader", "editor"])("does not show private member controls to %s", async (role) => {
  await withPeopleServer(async (catalog, owner, _base, asMember) => {
    const person = await catalog.people.update(owner, newPerson(role));
    const server = asMember({ workspaceId: owner.workspaceId, identityId: person.identityId });
    const response = await fetch(new URL("/dashboard?view=people", server.url));
    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain('aria-label="Member editor"');
    expect((await api(server.url, "people.me", {})).status).toBe(200);
  });
});

test("stages the checked people guide", async () => {
  expect(browsers).toBe(2);
  await stageGuide("people-and-access", [
    "Desktop and narrow dashboard tests created a member, changed the role, removed access, and read saved versions.",
    "Both dashboard journeys checked page errors and horizontal overflow.",
    "Separate reader and editor sessions were refused the private member controls.",
    "Account-token checks have a separate guide. Distributed collaboration remains unfinished.",
  ]);
});
