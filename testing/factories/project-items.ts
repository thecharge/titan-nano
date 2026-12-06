import { CatalogError } from "@titan/catalog";
import { type CatalogContent, CatalogContentSchema } from "@titan/types";
import { skill } from "./catalog.ts";
import { privateContents } from "./item-privacy.ts";
import { projectChange, projectRequest, withProject } from "./projects.ts";

export const projectItemCases = privateContents;

function scopedContent(content: CatalogContent, projectId: string, ownerId: string) {
  return CatalogContentSchema.parse({
    ...content,
    ...(content.kind === "knowledge" ? { projectId, ownerId, scope: "project" } : {}),
    access: { projectId, readers: [], writers: [] },
  });
}

async function unavailable(request: Promise<unknown>): Promise<boolean> {
  return request.then(
    () => false,
    (error: unknown) => {
      if (!(error instanceof CatalogError)) throw error;
      return error.code === "NOT_FOUND";
    },
  );
}

export async function projectItemJourney(content: CatalogContent) {
  return withProject(async (catalog, owner, project, peer) => {
    const sharedProject = await catalog.projects.update(owner, {
      ...projectChange(project),
      members: [...project.members, { identityId: peer.identityId, role: "editor" }],
    });
    const ownerHarness = { ...owner, contextId: crypto.randomUUID() };
    const peerHarness = { ...peer, contextId: crypto.randomUUID() };
    await catalog.projectContexts.select(ownerHarness, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: project.id,
    });
    await catalog.projectContexts.select(peerHarness, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: project.id,
    });
    const created = await catalog.create(ownerHarness, {
      requestKey: "create",
      content: scopedContent(content, project.id, owner.identityId),
    });
    const memberHidden = await unavailable(catalog.get(peerHarness, { id: created.id }));
    const privateHidden = await unavailable(catalog.get(owner, { id: created.id }));
    const shared = await catalog.update(ownerHarness, {
      id: created.id,
      expectedRevision: 1,
      requestKey: "share",
      content: {
        ...created.content,
        access: {
          projectId: project.id,
          readers: [],
          readerProjects: [project.id],
        },
      },
    });
    const visible = await catalog.get(peerHarness, { id: shared.id });
    const oldHidden = await unavailable(catalog.get(peerHarness, { id: shared.id, revision: 1 }));
    const events = await catalog.events(peerHarness, {});
    await catalog.projects.update(owner, {
      ...projectChange(sharedProject),
      members: project.members,
    });
    const revoked = await unavailable(catalog.get(peerHarness, { id: shared.id, revision: 2 }));
    const list = await catalog.list(peerHarness, {});
    const revokedEvents = await catalog.events(peerHarness, {});
    await catalog.projectContexts.release(peerHarness, {
      requestKey: "release",
      expectedRevision: 1,
    });
    return {
      memberHidden,
      privateHidden,
      oldHidden,
      revoked,
      visible: visible.id === shared.id,
      events: events.events.map((event) => event.action),
      list,
      revokedEvents: revokedEvents.events,
      released: !(await catalog.projectContexts.selection(peerHarness)).active,
    };
  });
}

export async function projectWriterJourney(role: string) {
  return withProject(async (catalog, owner, project, peer) => {
    const sharedProject = await catalog.projects.update(owner, {
      ...projectChange(project),
      members: [
        ...project.members,
        { identityId: peer.identityId, role: role === "removed" ? "editor" : role },
      ],
    });
    const contextId = crypto.randomUUID();
    const ownerHarness = { ...owner, contextId };
    const peerHarness = { ...peer, contextId };
    await catalog.projectContexts.select(ownerHarness, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: project.id,
    });
    await catalog.projectContexts.select(peerHarness, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: project.id,
    });
    const content = scopedContent(skill(), project.id, owner.identityId);
    const created = await catalog.create(ownerHarness, {
      requestKey: "create",
      content: {
        ...content,
        access: {
          projectId: project.id,
          readers: [],
          writerProjects: [project.id],
        },
      },
    });
    if (role === "removed")
      await catalog.projects.update(owner, {
        ...projectChange(sharedProject),
        members: project.members,
      });
    return catalog.update(peerHarness, {
      id: created.id,
      expectedRevision: 1,
      requestKey: "write",
      content: { ...created.content, title: "Changed through the project grant" },
    });
  });
}

export async function knowledgeProjectJourney(mode: string) {
  return withProject(async (catalog, owner, project) => {
    const identity = { ...owner, contextId: crypto.randomUUID() };
    await catalog.projectContexts.select(identity, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: project.id,
    });
    const content = CatalogContentSchema.parse({
      kind: "knowledge",
      title: "Project note",
      claim: "This note belongs to its selected project.",
      ownerId: owner.identityId,
      scope: "project",
      projectId: project.id,
      sources: [],
      trust: "unassessed",
      ...(mode === "implicit"
        ? {}
        : {
            access: {
              projectId:
                mode === "null" ? null : mode === "other" ? crypto.randomUUID() : project.id,
              readers: [],
            },
          }),
    });
    return catalog.create(identity, { requestKey: "knowledge", content });
  });
}

export async function crossProjectItem(source: string, write: boolean) {
  return withProject(async (catalog, owner, project, peer) => {
    const target = await catalog.projects.create(owner, projectRequest("Other work"));
    await catalog.projects.update(owner, {
      ...projectChange(target),
      members: [...target.members, { identityId: peer.identityId, role: "editor" }],
    });
    const author = { ...owner, contextId: crypto.randomUUID() };
    const reader = { ...peer, contextId: crypto.randomUUID() };
    const projectId = source === "private" ? null : project.id;
    await catalog.projectContexts.select(author, {
      requestKey: "select",
      expectedRevision: 0,
      projectId,
    });
    await catalog.projectContexts.select(reader, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: target.id,
    });
    const item = await catalog.create(author, {
      requestKey: "create",
      content: {
        ...skill(),
        access: {
          projectId,
          readers: [],
          readerProjects: write ? [] : [target.id],
          writerProjects: write ? [target.id] : [],
        },
      },
    });
    const selected = await catalog.get(reader, { id: item.id });
    const edited = write
      ? await catalog.update(reader, {
          id: item.id,
          expectedRevision: 1,
          requestKey: "edit",
          content: { ...selected.content, title: "Changed through shared project access" },
        })
      : selected;
    return {
      selected: selected.id === item.id,
      revision: edited.revision,
      retained: edited.content.access?.projectId === projectId,
      privateHidden: await unavailable(catalog.get(peer, { id: item.id })),
    };
  });
}

export async function removedProjectShare(source: string) {
  return withProject(async (catalog, owner, project, peer) => {
    const target = await catalog.projects.create(owner, projectRequest("Shared work"));
    await catalog.projects.update(owner, {
      ...projectChange(target),
      members: [...target.members, { identityId: peer.identityId, role: "reader" }],
    });
    const author = { ...owner, contextId: crypto.randomUUID() };
    const actor = { ...peer, contextId: crypto.randomUUID() };
    const projectId = source === "private" ? null : project.id;
    await catalog.projectContexts.select(author, {
      requestKey: "select",
      expectedRevision: 0,
      projectId,
    });
    await catalog.projectContexts.select(actor, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: target.id,
    });
    const created = await catalog.create(author, {
      requestKey: "create",
      content: {
        ...skill(),
        access: { projectId, readers: [peer.identityId], readerProjects: [target.id] },
      },
    });
    const visible = (await catalog.get(actor, { id: created.id, revision: 1 })).id === created.id;
    await catalog.update(author, {
      requestKey: "remove-share",
      id: created.id,
      expectedRevision: 1,
      content: {
        ...created.content,
        access: { projectId, readers: [peer.identityId], readerProjects: [] },
      },
    });
    return {
      visible,
      currentHidden: await unavailable(catalog.get(actor, { id: created.id })),
      historyHidden: await unavailable(catalog.get(actor, { id: created.id, revision: 1 })),
    };
  });
}
