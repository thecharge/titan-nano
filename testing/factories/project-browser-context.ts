import { serveLocal } from "@titan/server";
import { Telemetry } from "@titan/telemetry";
import { ProjectSelectionResultSchema } from "@titan/types";
import { closeFixtureResources } from "./fixture-cleanup.ts";
import { withPeople } from "./people.ts";
import { projectRequest } from "./projects.ts";

export async function browserProjectContext(path: string) {
  return withPeople(async (catalog, owner, database) => {
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    try {
      const page = await fetch(new URL(path, server.url));
      await page.body?.cancel();
      const cookie = page.headers.getSetCookie()[0]?.split(";")[0] ?? "";
      const contextId = cookie.split("=")[1];
      const project = await catalog.projects.create(owner, projectRequest());
      const selected = await fetch(new URL("/api/v1/projects.select", server.url), {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ requestKey: "select", expectedRevision: 0, projectId: project.id }),
      });
      const selection = ProjectSelectionResultSchema.parse(await selected.json()).result;
      const again = await fetch(new URL(path, server.url), { headers: { cookie } });
      await again.body?.cancel();
      const other = await fetch(new URL(path, server.url));
      await other.body?.cancel();
      const privateSelection = await catalog.projectContexts.selection(owner);
      return {
        status: page.status,
        attributes: page.headers.getSetCookie()[0]?.endsWith("; Path=/; HttpOnly; SameSite=Strict"),
        retained: selection.contextId === contextId && selection.projectId === project.id,
        repeated: again.headers.getSetCookie().length,
        separate: cookie !== other.headers.getSetCookie()[0]?.split(";")[0],
        private: privateSelection.projectId,
      };
    } finally {
      await closeFixtureResources([() => server.stop(true), () => telemetry.shutdown()]);
    }
  });
}

export async function invalidBrowserContext(mode: string) {
  return withPeople(async (catalog, owner, database) => {
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    const contextId = crypto.randomUUID();
    try {
      const cookie =
        mode === "invalid"
          ? "titan_context=wrong"
          : `titan_context=${contextId}; titan_context=${contextId}`;
      const response = await fetch(new URL("/api/v1/projects.selection", server.url), {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: "{}",
      });
      await response.body?.cancel();
      return response.status;
    } finally {
      await closeFixtureResources([() => server.stop(true), () => telemetry.shutdown()]);
    }
  });
}

export async function invalidMcpContext(mode: string) {
  return withPeople(async (catalog, owner, database) => {
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    const contextId = crypto.randomUUID();
    const url = new URL("/mcp", server.url);
    url.searchParams.append("titan_context", mode === "invalid" ? "wrong" : contextId);
    if (mode === "duplicate") url.searchParams.append("titan_context", contextId);
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-titan-context": crypto.randomUUID() },
        body: "{}",
      });
      await response.body?.cancel();
      return response.status;
    } finally {
      await closeFixtureResources([() => server.stop(true), () => telemetry.shutdown()]);
    }
  });
}
