import { afterAll, beforeAll, expect, test } from "bun:test";
import { Support } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { SupportInputSchema, SupportResultSchema } from "@titan/types";
import { supportBrowser } from "../../factories/browser-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { api, changedGrants, mcpClient, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
let client: Awaited<ReturnType<typeof mcpClient>>;
let checkedWidths = 0;
const input = SupportInputSchema.parse({
  kind: "bug",
  title: "Cannot load the workflow",
  details: "The page stays empty.",
  platform: "macos",
  harness: "Codex",
});
beforeAll(async () => {
  fixture = await serverFixture();
  client = await mcpClient(fixture.server.url);
});
afterAll(async () => {
  await client.close();
  await fixture.server.stop(true);
  await fixture.telemetry.shutdown();
  await fixture.database.close();
});
test.each(["bug", "feature"])(
  "prepares an unpublished %s through API, MCP, and SDK",
  async (kind) => {
    const request = { ...input, kind };
    const response = await api(fixture.server.url, Support.operation, request);
    expect(response.status).toBe(200);
    const result = SupportResultSchema.parse(await response.json()).result;
    const mcp = SupportResultSchema.parse(
      (await client.callTool({ name: Support.tool, arguments: request })).structuredContent,
    ).result;
    const sdk = SupportResultSchema.parse(
      await new TitanClient({ origin: fixture.server.url.origin }).call(Support.operation, request),
    ).result;
    expect(mcp).toEqual(result);
    expect(sdk).toEqual(result);
    expect(result.kind).toBe(kind);
    expect(result.published).toBe(false);
    expect(new URL(result.url).origin).toBe("https://github.com");
    expect(new URL(result.url).searchParams.get("body")).toBe(result.body);
    expect(result.body).toContain(input.details);
  },
);
test.each([
  "token=synthetic-only\n/home/example/private\nuser@example.invalid\nhttps://internal.invalid/secret\n192.168.10.2",
  "Bearer synthetic-only\nC:\\Users\\example\\private\n-----BEGIN PRIVATE KEY-----\nsynthetic-only\n-----END PRIVATE KEY-----",
])("masks sensitive values in all user fields: %s", async (details) => {
  const response = await api(fixture.server.url, Support.operation, {
    ...input,
    title: "See /Users/example/private",
    harness: "user@example.invalid",
    details,
  });
  const result = SupportResultSchema.parse(await response.json()).result;
  expect(result.redactions).toBeGreaterThanOrEqual(5);
  expect(result.title).not.toContain("example");
  expect(result.body).not.toContain("synthetic-only");
  expect(result.body).not.toContain("example");
  expect(decodeURIComponent(result.url)).not.toContain("synthetic-only");
});
test.each(['{"password":"synthetic-only"}', "{'api_key':'synthetic-only'}"])(
  "masks quoted credential fields: %s",
  async (details) => {
    const response = await api(fixture.server.url, Support.operation, { ...input, details });
    const result = SupportResultSchema.parse(await response.json()).result;
    expect(result.redactions).toBeGreaterThan(0);
    expect(result.body).not.toContain("synthetic-only");
    expect(decodeURIComponent(result.url)).not.toContain("synthetic-only");
  },
);
test.each(["private reproduction", "token=synthetic-security-value"])(
  "never puts security text in a public link: %s",
  async (details) => {
    const response = await api(fixture.server.url, Support.operation, {
      ...input,
      kind: "security",
      details,
    });
    const result = SupportResultSchema.parse(await response.json()).result;
    expect(result.url).toBe(Support.securityUrl);
    expect(result.title).toBe("");
    expect(result.body).toBe("");
    expect(result.published).toBe(false);
    expect(result.warning).toContain("Never post vulnerability details");
  },
);
test.each([
  { kind: "unknown" },
  { title: "x".repeat(161) },
  { details: "x".repeat(4001) },
  { logs: "private" },
])("rejects invalid report fields: %j", async (extra) => {
  const request = { ...input, ...extra };
  expect((await api(fixture.server.url, Support.operation, request)).status).toBe(400);
  expect((await client.callTool({ name: Support.tool, arguments: request })).isError).toBe(true);
});
test.each(["api", "mcp"])("denies revoked access through %s", async (mode) => {
  const denied = await changedGrants(fixture, "revoked", async () =>
    mode === "api"
      ? (await api(fixture.server.url, Support.operation, input)).status === 403
      : (await client.callTool({ name: Support.tool, arguments: input })).isError === true,
  );
  expect(denied).toBe(true);
});
test.each(["https://foreign.invalid", ""])(
  "refuses report forms without this origin: %s",
  async (origin) => {
    const body = new URLSearchParams(input);
    const response = await fetch(new URL(`/dashboard/${Support.operation}`, fixture.server.url), {
      method: "POST",
      headers: { origin },
      body,
    });
    expect(response.status).toBe(403);
  },
);
test.each([320, 1440])(
  "prepares reports in the dashboard at width %s",
  async (width) => {
    const result = await supportBrowser(fixture.server.url, width);
    expect(result.body).toContain("[removed]");
    expect(result.body).not.toContain("synthetic-only");
    expect(result.href).toContain("https://github.com/thecharge/titan-nano/issues/new?");
    expect(result.external).toEqual([]);
    expect(result.errors).toEqual([]);
    expect(result.overflow).toBe(false);
    expect(result.violations).toEqual([]);
    checkedWidths++;
  },
  20000,
);
test("stages the report guide after both browser checks", async () => {
  expect(checkedWidths).toBe(2);
  await stageGuide("report-a-problem", [
    "The scenario checked the same report draft through HTTP, MCP, and the SDK.",
    "Sensitive test values were masked. Security reports returned no report text.",
    "The browser checked the form at 320 and 1440 CSS pixels with no page errors, horizontal overflow, or measured accessibility violations.",
    "No GitHub issue was created. Private reporting availability was not checked.",
  ]);
});
