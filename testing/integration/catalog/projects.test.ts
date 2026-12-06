import { expect, test } from "bun:test";
import { newPerson, withPeople } from "../../factories/people.ts";
import {
  changedProjectReplay,
  deniedProjectCreation,
  projectChange,
  projectContextsJourney,
  projectRequest,
  withProject,
} from "../../factories/projects.ts";

test.each(["owner", "editor"])("creates a private project as %s", async (role) => {
  await withPeople(async (catalog, owner) => {
    const member = await catalog.people.update(owner, newPerson(role));
    const identity = { workspaceId: owner.workspaceId, identityId: member.identityId };
    const request = projectRequest();
    const created = await catalog.projects.create(identity, request);
    expect(await catalog.projects.create(identity, request)).toEqual(created);
    expect(await catalog.projects.read(identity, { id: created.id })).toEqual(created);
    expect(created.members).toEqual([{ identityId: member.identityId, role: "owner" }]);
    expect(await catalog.projects.list(owner, {})).toEqual([]);
  });
});

test.each(["reader", "revoked"])(
  "refuses project creation without write access: %s",
  async (role) => {
    await expect(deniedProjectCreation(role)).rejects.toMatchObject({ code: "ACCESS_DENIED" });
  },
);

test.each(["create", "update"])(
  "refuses changed project requests with a saved key: %s",
  async (mode) => {
    await expect(changedProjectReplay(mode)).rejects.toMatchObject({ code: "REVISION_CONFLICT" });
  },
);

test.each([1, 2])("pages visible projects with a page size of %s", async (limit) => {
  await withProject(async (catalog, owner, project, peer) => {
    await catalog.projects.create(owner, projectRequest("Second project"));
    expect(await catalog.projects.list(owner, { limit })).toHaveLength(limit);
    expect(await catalog.projects.list(owner, { search: "Release" })).toEqual([project]);
    expect(await catalog.projects.list(peer, {})).toEqual([]);
  });
});

test.each(["reader", "editor"])(
  "requires project ownership to edit a %s membership",
  async (role) => {
    await withProject(async (catalog, owner, project, peer) => {
      const shared = await catalog.projects.update(owner, {
        ...projectChange(project),
        members: [...project.members, { identityId: peer.identityId, role }],
      });
      expect(await catalog.projects.read(peer, { id: shared.id })).toEqual(shared);
      expect(await catalog.projects.history(peer, { id: shared.id })).toEqual([shared]);
      await expect(catalog.projects.update(peer, projectChange(shared))).rejects.toMatchObject({
        code: "ACCESS_DENIED",
      });
    });
  },
);

test.each([true, false])(
  "keeps harness project selections separate with release=%s",
  async (release) => {
    expect(await projectContextsJourney(release)).toEqual({
      selected: true,
      cleared: null,
      active: !release,
      revision: 2,
      isolated: 0,
      first: 1,
    });
  },
);
