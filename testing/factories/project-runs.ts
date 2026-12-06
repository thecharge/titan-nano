import { type Catalog, CatalogError } from "@titan/catalog";
import type { Identity, Project } from "@titan/types";
import { skill } from "./catalog.ts";
import { projectChange, projectRequest, withProject } from "./projects.ts";

async function selectedRun(catalog: Catalog, owner: Identity, project: Project, peer: Identity) {
  const saved = await catalog.projects.update(owner, {
    ...projectChange(project),
    members: [...project.members, { identityId: peer.identityId, role: "editor" }],
  });
  const author = { ...owner, contextId: crypto.randomUUID() };
  const actor = { ...peer, contextId: crypto.randomUUID() };
  for (const identity of [author, actor])
    await catalog.projectContexts.select(identity, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: project.id,
    });
  const access = { projectId: project.id, readers: [], writerProjects: [project.id] };
  const task = await catalog.create(author, {
    requestKey: "skill",
    content: { ...skill(), access },
  });
  const workflow = await catalog.create(author, {
    requestKey: "workflow",
    content: {
      kind: "workflow",
      title: "Project work",
      access,
      steps: [{ key: "check", skill: { id: task.id, revision: 1 }, persona: null, after: [] }],
    },
  });
  const run = await catalog.runs.start(author, {
    requestKey: "start",
    workflow: { id: workflow.id, revision: 1 },
    participants: [peer.identityId],
    brief: "Check the shared project work.",
  });
  return { author, actor, saved, run };
}

async function runError(request: Promise<unknown>) {
  return request.then(
    () => null,
    (error: unknown) => {
      if (!(error instanceof CatalogError)) throw error;
      return error.code;
    },
  );
}

export async function projectRunJourney(mode: string) {
  return withProject(async (catalog, owner, project, peer) => {
    const fixture = await selectedRun(catalog, owner, project, peer);
    if (mode === "selected") {
      await catalog.projectContexts.release(fixture.actor, {
        requestKey: "release",
        expectedRevision: 1,
      });
      await catalog.projectContexts.select(fixture.actor, {
        requestKey: "select-again",
        expectedRevision: 2,
        projectId: project.id,
      });
    }
    if (mode === "removed")
      await catalog.projects.update(owner, {
        ...projectChange(fixture.saved),
        members: project.members,
      });
    if (mode === "archived")
      await catalog.projects.update(owner, { ...projectChange(fixture.saved), active: false });
    const actor = mode === "private" ? peer : fixture.actor;
    const input = { id: fixture.run.id };
    const read = await runError(catalog.runs.read(actor, input));
    const events = await runError(catalog.runs.events(actor, input));
    const listed = await catalog.runs.list(actor, {});
    const claim = await runError(
      catalog.runs.claim(actor, {
        ...input,
        expectedRevision: 1,
        requestKey: "claim",
        step: "check",
        sessionId: crypto.randomUUID(),
        harness: "codex",
      }),
    );
    return {
      read,
      events,
      claim,
      listed: listed.length,
      pinned: fixture.run.projectId === project.id,
    };
  });
}

export async function changedRunReplay(mode: string) {
  return withProject(async (catalog, owner, project, peer) => {
    const fixture = await selectedRun(catalog, owner, project, peer);
    if (mode === "release")
      await catalog.projectContexts.release(fixture.author, {
        requestKey: "release",
        expectedRevision: 1,
      });
    else {
      const other = await catalog.projects.create(owner, projectRequest("Other work"));
      await catalog.projectContexts.select(fixture.author, {
        requestKey: "switch",
        expectedRevision: 1,
        projectId: other.id,
      });
    }
    const error = await runError(
      catalog.runs.start(fixture.author, {
        requestKey: "start",
        workflow: { id: fixture.run.workflow.id, revision: 1 },
        participants: [peer.identityId],
        brief: "Check the shared project work.",
      }),
    );
    await catalog.projectContexts.select(fixture.author, {
      requestKey: "restore",
      expectedRevision: 2,
      projectId: project.id,
    });
    const retained = await catalog.runs.read(fixture.author, { id: fixture.run.id });
    return { error, id: retained.id === fixture.run.id, revision: retained.revision };
  });
}

export async function stoppedProjectRun(mode: string) {
  return withProject(async (catalog, owner, project, peer) => {
    const fixture = await selectedRun(catalog, owner, project, peer);
    if (mode === "archived")
      await catalog.projects.update(owner, { ...projectChange(fixture.saved), active: false });
    if (mode === "removed")
      await catalog.projects.update(owner, {
        ...projectChange(fixture.saved),
        members: [{ identityId: peer.identityId, role: "owner" }],
      });
    const actor =
      mode === "participant"
        ? fixture.actor
        : mode === "outsider"
          ? { ...owner, identityId: crypto.randomUUID() }
          : owner;
    const request = { id: fixture.run.id, requestKey: "stop" };
    const result = await catalog.runs.stop(actor, request).catch((error: unknown) => {
      if (!(error instanceof CatalogError)) throw error;
      return error.code;
    });
    if (typeof result === "string") return result;
    const repeated = await catalog.runs.stop(actor, request);
    return {
      stopped: result.state === "cancelled",
      replayed: result.revision === repeated.revision,
      keys: Object.keys(result).sort(),
    };
  });
}
