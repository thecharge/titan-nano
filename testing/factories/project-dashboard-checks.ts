import { CatalogError } from "@titan/catalog";
import { projectChange, projectRequest } from "./projects.ts";
import { serverFixture } from "./server.ts";

export async function projectPagingPage(mode: string) {
  const fixture = await serverFixture();
  try {
    const first = await fixture.catalog.projects.create(
      fixture.identity,
      projectRequest("Paging project one"),
    );
    await fixture.catalog.projects.create(fixture.identity, projectRequest("Paging project two"));
    const identity = { ...fixture.identity, contextId: crypto.randomUUID() };
    await fixture.catalog.projectContexts.select(identity, {
      requestKey: "select",
      expectedRevision: 0,
      projectId: first.id,
    });
    if (mode === "closed")
      await fixture.catalog.projects.update(fixture.identity, {
        ...projectChange(first),
        active: false,
      });
    if (mode === "removed") {
      const peer = { ...fixture.identity, identityId: crypto.randomUUID() };
      await fixture.catalog.people.update(fixture.identity, {
        identityId: peer.identityId,
        name: "Replacement owner",
        role: "editor",
        active: true,
        bindings: [],
        expectedRevision: 0,
        requestKey: "peer",
      });
      await fixture.catalog.projects.update(fixture.identity, {
        ...projectChange(first),
        members: [{ identityId: peer.identityId, role: "owner" }],
      });
    }
    const path =
      mode === "paging"
        ? "/dashboard?view=projects&limit=1&search=Paging&projectActive=true"
        : "/dashboard?view=projects";
    const response = await fetch(new URL(path, fixture.server.url), {
      headers: { "x-titan-context": identity.contextId },
    });
    const html = await response.text();
    return {
      status: response.status,
      next: html.includes("Next project page"),
      retained: html.includes("search=Paging") && html.includes("projectActive=true"),
      removed: html.includes("Project access removed"),
      closed: html.includes('class="tag">Closed</span>'),
    };
  } finally {
    await fixture.close();
  }
}

export async function contextActivityPage(mode: string) {
  const fixture = await serverFixture();
  try {
    const identity = { ...fixture.identity, contextId: crypto.randomUUID() };
    const marker = "checked-project-activity";
    await fixture.telemetry.run(identity, marker, async () => true);
    await fixture.telemetry.flush();
    const contextId = mode === "own" ? identity.contextId : crypto.randomUUID();
    const response = await fetch(new URL("/dashboard?view=telemetry", fixture.server.url), {
      headers: { "x-titan-context": contextId },
    });
    return { status: response.status, visible: (await response.text()).includes(marker) };
  } finally {
    await fixture.close();
  }
}

export async function unavailableProjectPage(mode: string) {
  const fixture = await serverFixture();
  try {
    const project = await fixture.catalog.projects.create(fixture.identity, projectRequest());
    const contextId = crypto.randomUUID();
    await fixture.catalog.projectContexts.select(
      { ...fixture.identity, contextId },
      {
        requestKey: "select",
        expectedRevision: 0,
        projectId: project.id,
      },
    );
    fixture.catalog.projects.read = async () => {
      if (mode === "unavailable")
        throw new CatalogError("UNAVAILABLE", "Synthetic project store failure");
      throw new Error("Synthetic project store failure");
    };
    const response = await fetch(new URL("/dashboard?view=projects", fixture.server.url), {
      headers: { "x-titan-context": contextId },
    });
    return {
      status: response.status,
      leaked: (await response.text()).includes("Synthetic project store failure"),
    };
  } finally {
    await fixture.close();
  }
}
