import { afterAll, beforeAll, expect, test } from "bun:test";
import { McpToolName, OperationName, ServerSettings } from "@titan/constants";
import { CatalogResultSchema } from "@titan/types";
import { FixtureDatabase, skill, validContents } from "../../factories/catalog.ts";
import { api, changedGrants, mcpClient, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
let client: Awaited<ReturnType<typeof mcpClient>>;

beforeAll(async () => {
  fixture = await serverFixture();
  client = await mcpClient(fixture.server.url);
});

afterAll(async () => {
  await client?.close();
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(validContents)(
  "uses the same catalog contract through API and MCP: $kind",
  async (content) => {
    const prepared =
      content.kind === "knowledge" ? { ...content, ownerId: fixture.identity.identityId } : content;
    const draft = prepared.kind === "workflow" ? { ...prepared, steps: [] } : prepared;
    const created = await client.callTool({
      name: McpToolName[OperationName.create],
      arguments: { requestKey: crypto.randomUUID(), content: draft },
    });
    expect(created.isError).not.toBe(true);
    const record = CatalogResultSchema.parse(created.structuredContent).result;
    const response = await api(fixture.server.url, OperationName.get, { id: record.id });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ result: record });
  },
);

test.each(["First skill", "Second skill"])(
  "discovers and reads skills through the same MCP: %s",
  async (title) => {
    const created = await api(fixture.server.url, OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: { ...skill(), title },
    });
    const record = CatalogResultSchema.parse(await created.json()).result;
    const result = await client.callTool({
      name: McpToolName[OperationName.skillsRead],
      arguments: { id: record.id },
    });
    expect(result.isError).not.toBe(true);
    expect(result.structuredContent).toEqual({ result: record });
  },
);

test.each(["https://untrusted.invalid", "http://other.invalid"])(
  "rejects cross-origin local requests: %s",
  async (origin) => {
    const response = await api(fixture.server.url, OperationName.list, {}, origin);
    expect(response.status).toBe(403);
  },
);

test.each(["", "x".repeat(129)])(
  "rejects malformed writes through API and MCP: %#",
  async (requestKey) => {
    const input = { requestKey, content: skill() };
    const response = await api(fixture.server.url, OperationName.create, input);
    expect(response.status).toBe(400);
    const result = await client.callTool({
      name: McpToolName[OperationName.create],
      arguments: input,
    });
    expect(result.isError).toBe(true);
  },
);

test.each([OperationName.create, OperationName.skillsRead])(
  "exposes a matching OpenAPI and MCP operation: %s",
  async (name) => {
    const response = await fetch(new URL("/openapi.json", fixture.server.url));
    expect(response.status).toBe(200);
    const specification = await response.json();
    expect(specification.paths[ServerSettings.apiPrefix + name].post.operationId).toBe(
      `${name}.legacy`,
    );
    const discovered = await client.listTools();
    expect(discovered.tools.some((tool) => tool.name === McpToolName[name])).toBe(true);
  },
);

test.each(["trace", "metric", "log"])(
  "retains actual OpenTelemetry records in PostgreSQL: %s",
  async (signal) => {
    await fixture.telemetry.flush();
    const rows = await fixture.database.unsafe(FixtureDatabase.telemetry, [
      fixture.identity.workspaceId,
      signal,
    ]);
    expect(rows.length).toBeGreaterThan(0);
    expect(fixture.telemetry.health().exportFailures).toBe(0);
  },
);

test.each(["PRIVATE_SOURCE_FIXTURE_ONE", "PRIVATE_SOURCE_FIXTURE_TWO"])(
  "excludes authored content from telemetry: %s",
  async (marker) => {
    const response = await api(fixture.server.url, OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: { ...skill(), instructions: marker },
    });
    expect(response.status).toBe(200);
    await fixture.telemetry.flush();
    const rows = await fixture.database.unsafe(FixtureDatabase.telemetryPrivate, [
      fixture.identity.workspaceId,
      marker,
    ]);
    expect(rows[0].count).toBe(0);
  },
);

test.each(["reader", "revoked"])(
  "enforces changed grants through both interfaces: %s",
  async (mode) => {
    await changedGrants(fixture, mode, async () => {
      const request = { requestKey: crypto.randomUUID(), content: skill() };
      const response = await api(fixture.server.url, OperationName.create, request);
      expect(response.status).toBe(403);
      const result = await client.callTool({
        name: McpToolName[OperationName.create],
        arguments: request,
      });
      expect(result.isError).toBe(true);
    });
  },
);

test.each(["/missing", "/api/unknown"])("rejects unknown API paths: %s", async (path) => {
  const response = await fetch(new URL(path, fixture.server.url));
  expect(response.status).toBe(404);
});

test.each(["first.invalid", "second.invalid"])(
  "rejects DNS rebinding host headers: %s",
  async (host) => {
    const response = await fetch(new URL("/openapi.json", fixture.server.url), {
      headers: { host },
    });
    expect(response.status).toBe(403);
  },
);

test.each(["GET", "DELETE"])(
  "declines standalone MCP %s without holding an idle stream",
  async (method) => {
    const response = await fetch(new URL("/mcp", fixture.server.url), {
      method,
      headers: { accept: "text/event-stream" },
      signal: AbortSignal.timeout(1000),
    });
    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST");
    expect(await response.text()).toBe("");
  },
);

test.each([OperationName.skillsList, OperationName.get])(
  "marks read-only MCP operation %s",
  async (operation) => {
    const tools = await client.listTools();
    expect(
      tools.tools.find((tool) => tool.name === McpToolName[operation])?.annotations?.readOnlyHint,
    ).toBe(true);
    expect(client.getInstructions()).toContain("Saved knowledge has not been checked.");
  },
);

test.each([OperationName.create, OperationName.update])(
  "keeps write MCP operation %s outside read-only grants",
  async (operation) => {
    const tools = await client.listTools();
    expect(
      tools.tools.find((tool) => tool.name === McpToolName[operation])?.annotations?.readOnlyHint,
    ).toBe(false);
  },
);
