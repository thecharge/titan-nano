import { skill } from "./catalog.ts";
import { projectRequest, withProject } from "./projects.ts";

export async function selectedProjectWrite(mode: string) {
  return withProject(async (catalog, owner, project) => {
    const target = await catalog.projects.create(owner, projectRequest("Shared target"));
    const author = { ...owner, contextId: crypto.randomUUID() };
    const actor = { ...owner, contextId: crypto.randomUUID() };
    await catalog.projectContexts.select(author, {
      requestKey: "select-author",
      expectedRevision: 0,
      projectId: project.id,
    });
    const created = await catalog.create(author, {
      requestKey: "create",
      content: {
        ...skill(),
        access: {
          projectId: project.id,
          readers: [],
          readerProjects: [target.id],
          writerProjects: mode === "writer" ? [target.id] : [],
        },
      },
    });
    await catalog.projectContexts.select(actor, {
      requestKey: "select-actor",
      expectedRevision: 0,
      projectId: mode === "source" ? project.id : mode === "private" ? null : target.id,
    });
    return catalog.update(actor, {
      requestKey: "write",
      id: created.id,
      expectedRevision: 1,
      content: { ...created.content, title: "Changed through the selected write scope" },
    });
  });
}
