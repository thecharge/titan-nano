import { newPerson, withPeople } from "./people.ts";
import { projectChange, projectRequest } from "./projects.ts";

export async function projectPeopleJourney(mode: string) {
  return withPeople(async (catalog, owner) => {
    const peer = await catalog.people.update(owner, {
      ...newPerson("reader"),
      name: "Named project reader",
      bindings: [{ issuer: "https://identity.example/private", subject: "private-subject" }],
    });
    const outsider = await catalog.people.update(owner, {
      ...newPerson("editor"),
      name: "Private outsider name",
    });
    const otherOwner = { workspaceId: owner.workspaceId, identityId: outsider.identityId };
    const otherProject = await catalog.projects.create(otherOwner, projectRequest());
    await catalog.projects.update(otherOwner, {
      ...projectChange(otherProject),
      members: [...otherProject.members, { identityId: peer.identityId, role: "reader" }],
    });
    const created = await catalog.projects.create(owner, projectRequest());
    let project = await catalog.projects.update(owner, {
      ...projectChange(created),
      members: [...created.members, { identityId: peer.identityId, role: "reader" }],
    });
    const actor = { workspaceId: owner.workspaceId, identityId: peer.identityId };
    if (mode === "removed") {
      project = await catalog.projects.update(owner, {
        ...projectChange(project),
        members: created.members,
      });
    }
    if (mode === "revoked")
      await catalog.people.update(owner, {
        identityId: peer.identityId,
        name: peer.name,
        bindings: peer.bindings,
        role: peer.role,
        expectedRevision: peer.revision,
        requestKey: crypto.randomUUID(),
        active: false,
      });
    const identity = mode === "outsider" ? { ...actor, identityId: outsider.identityId } : actor;
    const first = await catalog.projects.people(identity, {
      id: mode === "invalid-id" ? "not-a-uuid" : project.id,
      search: mode === "search" ? "Named project" : "",
      limit: mode === "invalid-limit" ? 65 : mode === "page" ? 1 : 64,
    });
    const next =
      mode === "page"
        ? await catalog.projects.people(identity, {
            id: project.id,
            after: first[0]?.identityId,
            limit: 1,
          })
        : [];
    return {
      first,
      next,
      reader: peer.identityId,
      owner: owner.identityId,
      outsider: outsider.identityId,
    };
  });
}
