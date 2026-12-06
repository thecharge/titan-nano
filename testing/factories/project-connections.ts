import { newPerson } from "./people.ts";
import { withPeopleServer } from "./people-server.ts";
import { projectRequest } from "./projects.ts";

export async function changedConnectionForm(mode: string) {
  return withPeopleServer(async (catalog, owner, base) => {
    const project = await catalog.projects.create(owner, projectRequest());
    const current = { ...owner, contextId: crypto.randomUUID() };
    const person =
      mode === "foreign" ? await catalog.people.update(owner, newPerson("editor")) : null;
    const target = {
      ...owner,
      identityId: person?.identityId ?? owner.identityId,
      contextId: crypto.randomUUID(),
    };
    await catalog.projectContexts.select(current, {
      requestKey: "current",
      expectedRevision: 0,
      projectId: project.id,
    });
    await catalog.projectContexts.select(target, {
      requestKey: "target",
      expectedRevision: 0,
      projectId: null,
    });
    const body = new URLSearchParams({
      contextId: mode === "invalid" ? "wrong" : target.contextId,
      requestKey: "change-other",
      expectedRevision: mode === "stale" ? "0" : "1",
    });
    if (mode === "duplicate") body.append("contextId", target.contextId);
    const operation = mode === "release" ? "release" : "select";
    if (operation === "select") body.set("projectId", project.id);
    const response = await fetch(new URL(`/dashboard/projects.${operation}`, base), {
      method: "POST",
      headers: { origin: base.origin, "x-titan-context": current.contextId },
      body,
      redirect: "manual",
    });
    await response.body?.cancel();
    const after = await catalog.projectContexts.selection(target);
    const retained = await catalog.projectContexts.selection(current);
    return {
      status: response.status,
      currentUnchanged: retained.revision === 1 && retained.projectId === project.id,
      targetRevision: after.revision,
      targetPrivate: after.projectId === null,
      targetActive: after.active,
    };
  });
}

export async function pagedConnections(mode: string) {
  return withPeopleServer(async (catalog, owner, base) => {
    const contextId = crypto.randomUUID();
    for (let index = 0; index < 11; index++) {
      const identity = {
        ...owner,
        contextId: mode === "history" ? contextId : crypto.randomUUID(),
      };
      await catalog.projectContexts.select(identity, {
        requestKey: `selection-${index}`,
        expectedRevision: mode === "history" ? index : 0,
        projectId: null,
      });
    }
    const url = new URL("/dashboard?view=projects", base);
    if (mode === "history") url.searchParams.set("contextId", contextId);
    const response = await fetch(url);
    const html = await response.text();
    const matches = html.match(/href="([^"]*(?:contextAfter|contextBefore)=[^"]*)"/g) ?? [];
    const last = matches.at(-1)?.slice(6, -1).replaceAll("&amp;", "&");
    if (!last) throw new Error("Missing connection page link.");
    const next = await fetch(new URL(last, base));
    const nextHtml = await next.text();
    return {
      status: response.status,
      nextStatus: next.status,
      nextPage: html.includes("Next connection page"),
      older: html.includes("Older connection choices"),
      firstVersion: nextHtml.includes("Version 1: Private space - Open"),
      nextHasPage:
        nextHtml.includes("Next connection page") || nextHtml.includes("Older connection choices"),
    };
  });
}

export async function invalidConnectionHistory(input: unknown) {
  return withPeopleServer(async (_catalog, _owner, base) => {
    const response = await fetch(new URL("/api/v1/projects.contextHistory", base), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(input),
    });
    await response.body?.cancel();
    return response.status;
  });
}
