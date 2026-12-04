import { afterAll, beforeAll, expect, test } from "bun:test";
import { McpToolName, OperationName } from "@titan/constants";
import {
  dashboardEscapingFixture,
  dashboardJourney,
  dashboardPagingFixture,
  staleDashboardFixture,
} from "../../factories/browser-process.ts";
import { stageDashboardGuide } from "../../factories/dashboard.ts";
import { nativeDashboardProcess } from "../../factories/dashboard-process.ts";
import { api, changedGrants, mcpClient, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
let native: Awaited<ReturnType<typeof nativeDashboardProcess>>;
let client: Awaited<ReturnType<typeof mcpClient>>;

beforeAll(async () => {
  fixture = await serverFixture();
  native = await nativeDashboardProcess(fixture.identity);
  client = await mcpClient(fixture.server.url);
});

afterAll(async () => {
  await native.stop();
  await client.close();
  await fixture.server.stop(true);
  await fixture.telemetry.shutdown();
  await fixture.database.close();
});

test.each([
  { kind: "skill", narrow: false },
  { kind: "persona", narrow: true },
  { kind: "workflow", narrow: false },
  { kind: "knowledge", narrow: true },
])(
  "authors $kind through a real browser with narrow=$narrow",
  async ({ kind, narrow }) => {
    const result = await dashboardJourney(native.url, kind, narrow);
    expect(result.componentState).toEqual({
      selectedTitle: "page",
      detailsClosed: true,
      idHidden: true,
      noticeClosed: true,
    });
    expect(result.revealedId).toBe(true);
    expect(result.created.content.kind).toBe(kind);
    expect(result.created.revision).toBe(1);
    expect(result.updated.revision).toBe(2);
    expect(result.updated.content.title).toEndWith(" edited");
    expect(result.retired.revision).toBe(3);
    expect(result.retired.state).toBe("retired");
    expect(result.width.actual).toBeLessThanOrEqual(result.width.viewport);
    await stageDashboardGuide(result.version);
  },
  15000,
);

test.each(["First stale dashboard", "Second stale dashboard"])(
  "rejects stale browser edits: %s",
  async (title) => {
    const result = await staleDashboardFixture(native.url, title);
    expect(result.status).toBe(409);
    expect(result.alert).toContain("REVISION_CONFLICT");
    expect(result.record.revision).toBe(2);
    expect(result.record.content.title).toEndWith(" newer");
  },
);

test.each(["trace", "log"])(
  "reads real scoped %s telemetry through API and MCP",
  async (signal) => {
    await api(fixture.server.url, OperationName.list, {});
    await fixture.telemetry.flush();
    const response = await api(fixture.server.url, OperationName.telemetryRead, { signal });
    const result = await response.json();
    const called = await client.callTool({
      name: McpToolName[OperationName.telemetryRead],
      arguments: { signal },
    });
    expect(response.status).toBe(200);
    expect(result.result.length).toBeGreaterThan(0);
    expect(result.result[0].signal).toBe(signal);
    expect(called.isError).not.toBe(true);
    expect(
      await (await fetch(new URL("/dashboard?view=telemetry", fixture.server.url))).text(),
    ).toContain("Recent activity");
  },
);

test.each([
  { workspaceId: "10000000-0000-4000-8000-000000000001" },
  { before: "9223372036854775808" },
  { limit: 21 },
  { signal: "secret" },
])("rejects unsafe telemetry input: %j", async (input) => {
  expect((await api(fixture.server.url, OperationName.telemetryRead, input)).status).toBe(400);
  expect(
    (await client.callTool({ name: McpToolName[OperationName.telemetryRead], arguments: input }))
      .isError,
  ).toBe(true);
});

test.each(["/dashboard", "/dashboard?view=telemetry"])(
  "denies revoked dashboard access: %s",
  async (path) => {
    const status = await changedGrants(
      fixture,
      "revoked",
      async () => (await fetch(new URL(path, fixture.server.url))).status,
    );
    expect(status).toBe(403);
  },
);

test.each(["http://foreign.invalid", "null"])(
  "rejects cross-origin browser mutation: %s",
  async (origin) => {
    const response = await fetch(new URL("/dashboard/catalog.create", fixture.server.url), {
      method: "POST",
      headers: { origin },
      body: new URLSearchParams({ payload: "{}" }),
    });
    expect(response.status).toBe(403);
  },
);

test.each(["First paging fixture", "Second paging fixture"])(
  "keeps bounded pages and filter state: %s",
  async (prefix) => {
    const result = await dashboardPagingFixture(native.url, prefix);
    expect(result.first).toBe(20);
    expect(result.second).toBe(2);
    expect(result.search).toBe(prefix);
    expect(result.empty).toBe(0);
    expect(result.body).toContain("No matching items");
  },
);

test.each(["<script>window.__titan_xss=1</script>", "<img src=x onerror=window.__titan_xss=1>"])(
  "renders authored markup as text: %s",
  async (title) => {
    const result = await dashboardEscapingFixture(native.url, title);
    expect(result.status).toBe(200);
    expect(result.content).toContain(title);
    expect(result.injected).toBe(0);
    expect(result.executed).toBeUndefined();
    expect(result.csp).toContain("default-src 'none'");
  },
);
