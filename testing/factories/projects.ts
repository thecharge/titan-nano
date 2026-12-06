import type { Catalog } from "@titan/catalog";
import type { Identity, Project } from "@titan/types";
import { newPerson, withPeople } from "./people.ts";

export function projectRequest(name = "Release work") {
  return { name, description: "Shared project work", requestKey: crypto.randomUUID() };
}

export function projectChange(project: Project) {
  return {
    id: project.id,
    expectedRevision: project.revision,
    requestKey: crypto.randomUUID(),
    name: project.name,
    description: project.description,
    members: project.members,
    active: project.active,
  };
}

export async function withProject<T>(
  work: (catalog: Catalog, owner: Identity, project: Project, peer: Identity) => Promise<T>,
): Promise<T> {
  return withPeople(async (catalog, owner) => {
    const member = await catalog.people.update(owner, newPerson("editor"));
    const project = await catalog.projects.create(owner, projectRequest());
    return work(catalog, owner, project, {
      workspaceId: owner.workspaceId,
      identityId: member.identityId,
    });
  });
}

export async function deniedProjectCreation(role: string) {
  return withPeople(async (catalog, owner) => {
    const member = await catalog.people.update(owner, {
      ...newPerson(role === "revoked" ? "editor" : role),
      active: role !== "revoked",
    });
    const identity = { workspaceId: owner.workspaceId, identityId: member.identityId };
    return catalog.projects.create(identity, projectRequest());
  });
}

export async function projectContextsJourney(release: boolean) {
  return withProject(async (catalog, owner, project) => {
    const first = { ...owner, contextId: crypto.randomUUID() };
    const second = { ...owner, contextId: crypto.randomUUID() };
    const selected = await catalog.projectContexts.select(first, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: project.id,
    });
    const cleared = release
      ? await catalog.projectContexts.release(first, {
          requestKey: "clear",
          expectedRevision: selected.revision,
        })
      : await catalog.projectContexts.select(first, {
          requestKey: "clear",
          expectedRevision: selected.revision,
          projectId: null,
        });
    return {
      selected: selected.projectId === project.id,
      cleared: cleared.projectId,
      active: cleared.active,
      revision: cleared.revision,
      isolated: (await catalog.projectContexts.selection(second)).revision,
      first: (await catalog.projectContexts.list(owner, {})).length,
    };
  });
}

export async function projectOwnerChange(mode: string, replacement: boolean) {
  return withProject(async (catalog, owner, project, peer) => {
    const updated = await catalog.projects.update(owner, {
      ...projectChange(project),
      members: [{ identityId: peer.identityId, role: "owner" }],
    });
    const actor = { ...peer, contextId: crypto.randomUUID() };
    if (replacement)
      await catalog.projects.update(actor, {
        ...projectChange(updated),
        members: [...updated.members, { identityId: owner.identityId, role: "owner" }],
      });
    const person = await catalog.people.read(owner, { identityId: peer.identityId });
    return catalog.people.update(owner, {
      identityId: person.identityId,
      name: person.name,
      bindings: person.bindings,
      expectedRevision: person.revision,
      requestKey: crypto.randomUUID(),
      active: mode !== "removed",
      role: mode === "reader" ? "reader" : person.role,
    });
  });
}

export async function changedProjectReplay(mode: string) {
  return withProject(async (catalog, owner, project) => {
    if (mode === "create") {
      const request = projectRequest();
      await catalog.projects.create(owner, request);
      return catalog.projects.create(owner, { ...request, name: "Changed request" });
    }
    const request = projectChange(project);
    await catalog.projects.update(owner, request);
    return catalog.projects.update(owner, { ...request, name: "Changed request" });
  });
}
