import { afterAll, beforeAll, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import { TitanClient } from "@titan/sdk";
import { CatalogResultSchema, EventResultSchema } from "@titan/types";
import { componentBrowser } from "../../factories/browser-process.ts";
import {
  componentContent,
  componentEvent,
  componentKinds,
  invalidComponents,
} from "../../factories/components.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { api, changedGrants, mcpClient, serverFixture } from "../../factories/server.ts";

let checkedBrowsers = 0;
let checkedTypes = 0;
let checkedRefusals = 0;
let checkedGrants = 0;
let fixture: Awaited<ReturnType<typeof serverFixture>>;
let client: Awaited<ReturnType<typeof mcpClient>>;
beforeAll(async () => {
  await rm(
    new URL("../../../.titan-delivery/documentation-stage/component-authoring.md", import.meta.url),
    { force: true },
  );
  await rm(
    new URL(
      "../../../.titan-delivery/documentation-stage/component-authoring.md.receipt.json",
      import.meta.url,
    ),
    { force: true },
  );
  fixture = await serverFixture();
  client = await mcpClient(fixture.server.url);
});
afterAll(async () => {
  await client?.close();
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(componentKinds)(
  "authors and explores %s through API, MCP, SDK, and streams",
  async (type) => {
    const sdk = new TitanClient({ origin: fixture.server.url.origin });
    const before = EventResultSchema.parse(
      await (await api(fixture.server.url, "events.read", {})).json(),
    ).result;
    const input = { requestKey: crypto.randomUUID(), content: componentContent(type) };
    const response = await api(fixture.server.url, "catalog.create", input);
    expect(response.status).toBe(200);
    const saved = CatalogResultSchema.parse(await response.json()).result;
    const retried = CatalogResultSchema.parse(
      (await client.callTool({ name: "catalog_create", arguments: input })).structuredContent,
    ).result;
    expect(retried).toEqual(saved);
    expect((await sdk.call("catalog.get", { id: saved.id })).result).toEqual(saved);
    const found = await sdk.call("catalog.list", {
      kind: "component",
      search: input.content.title,
    });
    expect(found.result.map((record) => record.id)).toContain(saved.id);
    expect(await componentEvent(fixture, before.cursor)).toContain(saved.id);
    const updated = await sdk.call("catalog.update", {
      id: saved.id,
      expectedRevision: 1,
      requestKey: crypto.randomUUID(),
      content: { ...input.content, title: `Changed ${type}` },
    });
    expect(updated.result.revision).toBe(2);
    expect((await sdk.call("catalog.get", { id: saved.id, revision: 1 })).result.content).toEqual(
      input.content,
    );
    const archived = await sdk.call("catalog.delete", {
      id: saved.id,
      expectedRevision: 2,
      requestKey: crypto.randomUUID(),
    });
    expect(archived.result.state).toBe("retired");
    checkedTypes += 1;
  },
);
test.each(invalidComponents)("refuses invalid component configuration: %j", async (content) => {
  const input = { requestKey: crypto.randomUUID(), content };
  expect((await api(fixture.server.url, "catalog.create", input)).status).toBe(400);
  expect((await client.callTool({ name: "catalog_create", arguments: input })).isError).toBe(true);
  checkedRefusals += 1;
});
test.each(["reader", "revoked"])("blocks configuration changes for %s", async (mode) => {
  expect(
    await changedGrants(
      fixture,
      mode,
      async () =>
        (
          await api(fixture.server.url, "catalog.create", {
            requestKey: crypto.randomUUID(),
            content: componentContent(),
          })
        ).status,
    ),
  ).toBe(403);
  checkedGrants += 1;
});
test.each([
  { type: "api", width: 1440 },
  { type: "api", width: 320 },
  { type: "mcp-http", width: 1440 },
  { type: "mcp-http", width: 320 },
  { type: "mcp-stdio", width: 1440 },
  { type: "mcp-stdio", width: 320 },
  { type: "script", width: 1440 },
  { type: "script", width: 320 },
])(
  "edits component settings in the dashboard: %j",
  async ({ type, width }) => {
    const result = await componentBrowser(fixture.server.url, type, width);
    expect(result.kind).toBe(type);
    expect(result.programVisible).toBe(type === "mcp-stdio");
    expect(result.sourceVisible).toBe(type === "script");
    expect(result.timeoutMs).toBe(12345);
    expect(result.routes).toBe(1);
    expect(result.settings).toBe(1);
    expect(result.saved).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.external).toEqual([]);
    expect(result.violations).toEqual([]);
    expect(result.overflow).toBe(false);
    checkedBrowsers += 1;
  },
  20000,
);
test("stages the checked component authoring guide", async () => {
  expect(checkedBrowsers).toBe(8);
  expect(checkedTypes).toBe(4);
  expect(checkedRefusals).toBe(invalidComponents.length);
  expect(checkedGrants).toBe(2);
  const found = await new TitanClient({ origin: fixture.server.url.origin }).call("catalog.list", {
    kind: "component",
    limit: 100,
  });
  expect(found.result.length).toBeGreaterThanOrEqual(8);
  await stageGuide("component-authoring", [
    "API, HTTP MCP, standard input and output MCP, and script drafts passed create, read, edit, archive, and saved-version checks.",
    "HTTP, MCP, the SDK, and SSE read the saved records and events.",
    "Browser forms saved all four types at 320 and 1440 CSS pixels without measured accessibility violations, page errors, or external requests.",
    "Missing programs and script languages did not prevent authoring. No component was executed or contacted.",
    "Live routing, secret resolution, protocol discovery, and full product acceptance remain unfinished.",
  ]);
});
