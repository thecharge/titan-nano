import { McpToolName, OperationName } from "@titan/constants";
import { CatalogListResultSchema, CatalogResultSchema } from "@titan/types";
import { projectRequest } from "./projects.ts";
import { api, mcpClient, type serverFixture } from "./server.ts";

export async function scopedCatalog(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  scope: string,
) {
  const search = `Filtered ${crypto.randomUUID()}`;
  const project = await fixture.catalog.projects.create(fixture.identity, projectRequest());
  for (const space of ["user", "project"]) {
    const selection = await fixture.catalog.projectContexts.selection(fixture.identity);
    await fixture.catalog.projectContexts.select(fixture.identity, {
      requestKey: crypto.randomUUID(),
      expectedRevision: selection.revision,
      projectId: space === "project" ? project.id : null,
    });
    CatalogResultSchema.parse(
      await (
        await api(fixture.server.url, OperationName.create, {
          requestKey: crypto.randomUUID(),
          content: {
            kind: "knowledge",
            title: `${search} ${space}`,
            claim: "Read the saved result.",
            scope: space,
            ownerId: fixture.identity.identityId,
            projectId: space === "project" ? project.id : null,
            sources: [],
            trust: "unassessed",
          },
        })
      ).json(),
    );
  }
  const selection = await fixture.catalog.projectContexts.selection(fixture.identity);
  await fixture.catalog.projectContexts.select(fixture.identity, {
    requestKey: crypto.randomUUID(),
    expectedRevision: selection.revision,
    projectId: scope === "project" ? project.id : null,
  });
  const input = { kind: "knowledge", scope, search, limit: 1 };
  const response = await api(fixture.server.url, OperationName.list, input);
  const client = await mcpClient(fixture.server.url);
  try {
    const result = await client.callTool({
      name: McpToolName[OperationName.list],
      arguments: input,
    });
    const page = await response.json();
    const records = response.ok ? CatalogListResultSchema.parse(page).result : [];
    const after = records.at(-1)?.id;
    const next = after
      ? CatalogListResultSchema.parse(
          await (await api(fixture.server.url, OperationName.list, { ...input, after })).json(),
        ).result
      : [];
    return {
      status: response.status,
      page,
      mcp: result.structuredContent,
      error: result.isError,
      records,
      next,
    };
  } finally {
    await client.close();
  }
}
