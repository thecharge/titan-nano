import { CatalogListResultSchema, CatalogResultSchema } from "@titan/types";
import { skill } from "./catalog.ts";
import { api, mcpClient, serverFixture } from "./server.ts";

export async function discoverLinkedSkill(mode: string) {
  const fixture = await serverFixture();
  const client = await mcpClient(fixture.server.url);
  try {
    const base = await fixture.catalog.create(fixture.identity, {
      requestKey: crypto.randomUUID(),
      content: skill(),
    });
    const dependencies = [{ id: base.id, revision: mode === "missing-revision" ? 99 : 1 }];
    if (mode === "missing-id") dependencies[0] = { id: crypto.randomUUID(), revision: 1 };
    const created = await api(fixture.server.url, "catalog.create", {
      requestKey: crypto.randomUUID(),
      content: {
        ...skill(),
        title: "Linked discovery fixture",
        dependencies,
      },
    });
    if (!created.ok) return { status: created.status, api: [], mcp: [] };
    const record = CatalogResultSchema.parse(await created.json()).result;
    const response = await api(fixture.server.url, "catalog.search", {
      search: record.content.title,
    });
    const page = CatalogListResultSchema.parse(await response.json()).result;
    const discovered = await client.callTool({
      name: "skills_list",
      arguments: { search: record.content.title },
    });
    return {
      status: created.status,
      api: page.map((item) => item.id),
      mcp: CatalogListResultSchema.parse(discovered.structuredContent).result.map(
        (item) => item.id,
      ),
    };
  } finally {
    await client.close();
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  }
}
