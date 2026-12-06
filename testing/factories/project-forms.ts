import { newPerson } from "./people.ts";
import { withPeopleServer } from "./people-server.ts";
import { projectChange, projectRequest } from "./projects.ts";

export async function refusedProjectForm(mode: string) {
  return withPeopleServer(async (catalog, owner, base) => {
    const project = await catalog.projects.create(owner, projectRequest());
    const body = new URLSearchParams({
      id: project.id,
      expectedRevision: "1",
      requestKey: "form",
      name: "Refused project change",
      description: "This change must not be saved.",
      active: "true",
    });
    if (mode !== "missing-id")
      body.append("memberIds", mode === "foreign" ? crypto.randomUUID() : owner.identityId);
    if (mode !== "missing-role")
      body.append("memberRoles", mode === "role" ? "administrator" : "owner");
    if (mode === "duplicate") body.append("expectedRevision", "1");
    const response = await fetch(new URL("/dashboard/projects.update", base), {
      method: "POST",
      headers: { origin: mode === "origin" ? "https://outside.example" : base.origin },
      body,
      redirect: "manual",
    });
    await response.body?.cancel();
    const current = await catalog.projects.read(owner, { id: project.id });
    return {
      status: response.status,
      unchanged: current.revision === 1 && current.name === project.name,
    };
  });
}

export async function removeProjectMember(mode: string) {
  return withPeopleServer(async (catalog, owner, base) => {
    const peer = await catalog.people.update(owner, newPerson("reader"));
    const initial = await catalog.projects.create(owner, projectRequest());
    const project = await catalog.projects.update(owner, {
      ...projectChange(initial),
      members: [...initial.members, { identityId: peer.identityId, role: "reader" }],
    });
    const body = new URLSearchParams({
      id: project.id,
      expectedRevision: String(project.revision),
      requestKey: crypto.randomUUID(),
      name: project.name,
      description: project.description,
      active: "true",
    });
    body.append("memberIds", owner.identityId);
    body.append("memberRoles", "owner");
    body.append("memberIds", mode === "empty" ? "" : peer.identityId);
    body.append("memberRoles", mode === "empty" ? "reader" : "remove");
    const response = await fetch(new URL("/dashboard/projects.update", base), {
      method: "POST",
      headers: { origin: base.origin },
      body,
      redirect: "manual",
    });
    await response.body?.cancel();
    const current = await catalog.projects.read(owner, { id: project.id });
    return {
      status: response.status,
      members: current.members,
      owner: owner.identityId,
      revision: current.revision,
    };
  });
}

export async function projectReadOnlyPage(role: string) {
  return withPeopleServer(async (catalog, owner, base, asMember) => {
    const member = await catalog.people.update(owner, newPerson(role));
    const project = await catalog.projects.create(owner, projectRequest());
    await catalog.projects.update(owner, {
      ...projectChange(project),
      members: [
        ...project.members,
        { identityId: member.identityId, role: role === "reader" ? "owner" : "reader" },
      ],
    });
    const server = asMember({ workspaceId: owner.workspaceId, identityId: member.identityId });
    const response = await fetch(new URL(`/dashboard?view=projects&id=${project.id}`, server.url));
    const html = await response.text();
    return {
      status: response.status,
      editor: html.includes('aria-label="Project editor"'),
      create: html.includes('aria-label="Create project"'),
      history: html.includes("Saved project version 2"),
      local: base.hostname === "127.0.0.1",
    };
  });
}
