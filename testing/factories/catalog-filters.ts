import { McpToolName, OperationName } from "@titan/constants";
import { CatalogListResultSchema, CatalogResultSchema } from "@titan/types";
import { api, mcpClient, type serverFixture } from "./server.ts";

export async function scopedCatalog(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  scope: string,
) {
  const search = `Filtered ${crypto.randomUUID()}`;
  for (const space of ["user", "project"])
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
            projectId: space === "project" ? fixture.identity.workspaceId : null,
            sources: [],
            trust: "unassessed",
          },
        })
      ).json(),
    );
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
