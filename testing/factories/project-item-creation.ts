import { skill } from "./catalog.ts";
import { withProject } from "./projects.ts";

export async function projectItemCreation(mode: string) {
  return withProject(async (catalog, owner, project) => {
    const identity = { ...owner, contextId: crypto.randomUUID() };
    const selected = mode === "private" ? null : project.id;
    await catalog.projectContexts.select(identity, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: selected,
    });
    const projectId =
      mode === "foreign" ? crypto.randomUUID() : mode === "missing" ? null : selected;
    return catalog.create(identity, {
      requestKey: "create",
      content: { ...skill(), access: { projectId, readers: [], writers: [] } },
    });
  });
}
