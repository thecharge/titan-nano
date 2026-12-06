import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { harnessMcpUrl } from "@titan/config";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { Telemetry } from "@titan/telemetry";
import {
  HarnessInstallSchema,
  type OperationKey,
  OperationSchemas,
  ProjectContextsResultSchema,
  ProjectResultSchema,
  ProjectSelectionResultSchema,
  ProjectsResultSchema,
} from "@titan/types";
import { closeFixtureResources } from "./fixture-cleanup.ts";
import { withPeople } from "./people.ts";
import { projectChange, projectRequest } from "./projects.ts";

export async function projectClientJourney(mode: string) {
  return withPeople(async (catalog, owner, database) => {
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    const contextId = crypto.randomUUID();
    const sdk = new TitanClient({ origin: server.url.origin, contextId });
    const mcp = new Client({ name: "project-client-test", version: "1" });
    const headers = { "x-titan-context": contextId, "content-type": "application/json" };
    try {
      await mcp.connect(
        new StreamableHTTPClientTransport(new URL("/mcp", server.url), {
          requestInit: { headers },
        }),
      );
      async function call(operation: OperationKey, input: unknown): Promise<unknown> {
        const parameters = OperationSchemas[operation].input.parse(input);
        if (mode === "sdk") return sdk.call(operation, parameters);
        if (mode === "mcp") {
          const result = await mcp.callTool({
            name: OperationSchemas[operation].toolName,
            arguments: parameters,
          });
          if (result.isError) throw new Error("Project MCP request refused.");
          return OperationSchemas[operation].output.parse(result.structuredContent);
        }
        const response = await fetch(new URL(`/api/v1/${operation}`, server.url), {
          method: "POST",
          headers,
          body: JSON.stringify(parameters),
        });
        if (response.status !== 200) throw new Error("Project API request refused.");
        return OperationSchemas[operation].output.parse(await response.json());
      }
      const request = projectRequest();
      const first = ProjectResultSchema.parse(await call("projects.create", request)).result;
      const replay = ProjectResultSchema.parse(await call("projects.create", request)).result;
      const changed = ProjectResultSchema.parse(
        await call("projects.update", { ...projectChange(first), name: "Checked project" }),
      ).result;
      const read = ProjectResultSchema.parse(await call("projects.read", { id: first.id })).result;
      const list = ProjectsResultSchema.parse(
        await call("projects.list", { search: "Checked" }),
      ).result;
      const history = ProjectsResultSchema.parse(
        await call("projects.history", { id: first.id }),
      ).result;
      const events = await call("projects.events", { topic: "projects" });
      const selected = ProjectSelectionResultSchema.parse(
        await call("projects.select", {
          requestKey: "select",
          expectedRevision: 0,
          projectId: first.id,
        }),
      ).result;
      const selection = ProjectSelectionResultSchema.parse(
        await call("projects.selection", {}),
      ).result;
      const contexts = ProjectContextsResultSchema.parse(
        await call("projects.contexts", {}),
      ).result;
      const released = ProjectSelectionResultSchema.parse(
        await call("projects.release", { requestKey: "release", expectedRevision: 1 }),
      ).result;
      const contextHistory = ProjectContextsResultSchema.parse(
        await call("projects.contextHistory", { contextId }),
      ).result;
      const stream = sdk.events({ topic: "projects" });
      const event = await stream.next();
      await stream.return();
      return {
        replay: replay.id === first.id,
        changed: changed.revision,
        read: read.name,
        list: list.map((project) => project.id),
        ownId: first.id,
        history: history.map((project) => project.revision),
        events,
        selected:
          selected.projectId === first.id &&
          selected.contextId === contextId &&
          sdk.contextId === contextId,
        selection: selection.projectId === first.id,
        contexts: contexts.map((context) => context.contextId),
        contextId,
        released: released.projectId === null && !released.active,
        contextHistory: contextHistory.map((record) => record.revision),
        stream: event.value?.action,
      };
    } finally {
      await closeFixtureResources([
        () => mcp.close(),
        () => server.stop(true),
        () => telemetry.shutdown(),
      ]);
    }
  });
}

export async function separateHarnessProjects(clients: readonly string[]) {
  return withPeople(async (catalog, owner, database) => {
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    const handles: Client[] = [];
    try {
      for (const name of clients) {
        const input = HarnessInstallSchema.parse({
          client: name,
          origin: server.url.origin,
          project: "/fixture/project",
          profile: "/fixture/profile",
        });
        const url = harnessMcpUrl(input);
        requireStableContext(url, input);
        const client = new Client({ name, version: "1" });
        handles.push(client);
        await client.connect(new StreamableHTTPClientTransport(new URL(url)));
      }
      const first = handles[0];
      const second = handles[1];
      if (!first || !second) throw new Error("Two harnesses are required.");
      const project = await catalog.projects.create(owner, projectRequest());
      const selected = ProjectSelectionResultSchema.parse(
        (
          await first.callTool({
            name: "projects_select",
            arguments: { requestKey: "select", expectedRevision: 0, projectId: project.id },
          })
        ).structuredContent,
      ).result;
      const other = ProjectSelectionResultSchema.parse(
        (
          await second.callTool({
            name: "projects_selection",
            arguments: {},
          })
        ).structuredContent,
      ).result;
      return {
        selected: selected.projectId === project.id,
        private: other.projectId === null,
        separate: selected.contextId !== other.contextId,
      };
    } finally {
      await closeFixtureResources([
        ...handles.map((client) => () => client.close()),
        () => server.stop(true),
        () => telemetry.shutdown(),
      ]);
    }
  });
}

function requireStableContext(
  url: string,
  input: ReturnType<typeof HarnessInstallSchema.parse>,
): void {
  if (url !== harnessMcpUrl(input)) throw new Error("Harness context changed during setup.");
}
