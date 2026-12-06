import { mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ArtifactState } from "@titan/constants";
import { seedArtifactIndex } from "./artifact-index.ts";
import { artifactMetadataBrowser, artifactRootBrowser } from "./browser-process.ts";
import { newPerson } from "./people.ts";
import { withPeopleServer } from "./people-server.ts";
import { projectRequest } from "./projects.ts";

export async function artifactRootDashboard(narrow: boolean, scope: string, mode: string) {
  const directory = await mkdtemp(join(tmpdir(), "titan-artifact-dashboard-"));
  try {
    await mkdir(join(directory, "folder"));
    if (mode === "linked") await symlink(join(directory, "folder"), join(directory, "alias"));
    return await withPeopleServer(async (catalog, owner, base, asMember) => {
      const person = await catalog.people.update(owner, newPerson("reader"));
      const project =
        scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
      const target =
        mode === "reader" ? asMember({ ...owner, identityId: person.identityId }).url : base;
      return artifactRootBrowser(
        target,
        narrow,
        join(directory, mode === "linked" ? "alias" : "folder"),
        project?.id ?? null,
        mode !== "ready",
      );
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function artifactMetadataDashboard(narrow: boolean, scope: string) {
  return withPeopleServer(async (catalog, owner, base, _asMember, database) => {
    const project =
      scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
    const seeded = await seedArtifactIndex(database, owner, project?.id ?? null);
    const result = await artifactMetadataBrowser(
      base,
      narrow,
      seeded.id,
      seeded.rootId,
      project?.id ?? null,
    );
    return {
      ...result,
      privateLocation: JSON.stringify(result).includes(seeded.location),
      privateObject: JSON.stringify(result).includes(seeded.objectKey),
      checksum: result.metadata?.includes(seeded.checksum),
    };
  });
}

export async function artifactDashboardRead(scope: string, mode: string) {
  return withPeopleServer(async (catalog, owner, base, asMember, database) => {
    const project =
      scope === "project" ? await catalog.projects.create(owner, projectRequest()) : null;
    const seeded = await seedArtifactIndex(
      database,
      owner,
      project?.id ?? null,
      mode === "pending" ? ArtifactState.Pending : ArtifactState.Ready,
    );
    const peer = await catalog.people.update(owner, newPerson("reader"));
    const actor = mode === "peer" ? { ...owner, identityId: peer.identityId } : owner;
    const contextId = crypto.randomUUID();
    await catalog.projectContexts.select(
      { ...actor, contextId },
      { requestKey: "read-scope", expectedRevision: 0, projectId: project?.id ?? null },
    );
    const query = new URLSearchParams({ view: "artifacts", id: seeded.id });
    if (mode === "missing-revision") query.set("revision", "2");
    const response = await fetch(
      new URL(`/dashboard?${query}`, mode === "peer" ? asMember(actor).url : base),
      { headers: { "x-titan-context": contextId } },
    );
    const text = await response.text();
    return {
      status: response.status,
      privateLocation: text.includes(seeded.location),
      privateObject: text.includes(seeded.objectKey),
      named: text.includes("Review notes"),
      pending: text.includes("&quot;state&quot;: &quot;pending&quot;"),
    };
  });
}

export async function artifactDashboardForm(mode: string) {
  return withPeopleServer(async (_catalog, _owner, base) => {
    const input = new URLSearchParams({
      requestKey: "invalid-form",
      location: "/missing-artifact-dashboard",
    });
    if (mode === "duplicate") input.append("location", "/another-missing-folder");
    if (mode === "extra") input.set("ownerId", crypto.randomUUID());
    const response = await fetch(new URL("/dashboard/artifacts.roots.register", base), {
      method: "POST",
      headers: { origin: base.origin, "content-type": "application/x-www-form-urlencoded" },
      body: input,
    });
    await response.body?.cancel();
    return response.status;
  });
}
