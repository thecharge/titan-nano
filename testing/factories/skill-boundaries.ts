import { TitanClient } from "@titan/sdk";
import type { CatalogContent } from "@titan/types";
import { validContents } from "./catalog.ts";
import { api, mcpClient, type serverFixture } from "./server.ts";

export const nonSkillContents = validContents.filter(
  (content) => content.kind === "persona" || content.kind === "workflow",
);

export async function nonSkillRead(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  content: CatalogContent,
) {
  const sdk = new TitanClient({ origin: fixture.server.url.origin });
  const created = await sdk.call("catalog.create", {
    requestKey: crypto.randomUUID(),
    content: content.kind === "workflow" ? { ...content, steps: [] } : content,
  });
  const client = await mcpClient(fixture.server.url);
  try {
    const response = await api(fixture.server.url, "skills.read", { id: created.result.id });
    const mcp = await client.callTool({
      name: "skills_read",
      arguments: { id: created.result.id },
    });
    return { status: response.status, body: await response.json(), mcp };
  } finally {
    await client.close();
  }
}

export async function malformedCatalogWrite(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  body: string,
) {
  const before = await fixture.catalog.list(fixture.identity, {});
  const response = await fetch(new URL("/api/catalog.create", fixture.server.url), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
  return {
    status: response.status,
    body: await response.json(),
    unchanged:
      JSON.stringify(before) === JSON.stringify(await fixture.catalog.list(fixture.identity, {})),
  };
}
