import { afterAll, beforeAll, expect, test } from "bun:test";
import { ServerSettings } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { AboutResultSchema } from "@titan/types";
import { aboutBrowser } from "../../factories/browser-process.ts";
import {
  activityFailureAbout,
  databaseFailureAbout,
  revokedAbout,
} from "../../factories/lifecycle.ts";
import { api, changedGrants, mcpClient, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
let client: Awaited<ReturnType<typeof mcpClient>>;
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
test.each(["get", "api"])("finds its real dashboard through %s", async (mode) => {
  const response =
    mode === "get"
      ? await fetch(new URL("/about", fixture.server.url))
      : await api(fixture.server.url, "about", {});
  const about = AboutResultSchema.parse(await response.json()).result;
  expect(response.status).toBe(200);
  expect(about.version).toBe(ServerSettings.version);
  expect(about.dashboardUrl).toBe(new URL("/dashboard", fixture.server.url).href);
  expect(about.checks.database.status).toBe("ready");
  expect(about.status).toBe("ready");
  expect(JSON.stringify(about)).not.toContain("postgres://");
});
test.each(["mcp", "sdk"])("reads the same about contract through %s", async (mode) => {
  const result =
    mode === "sdk"
      ? await new TitanClient({ origin: fixture.server.url.origin }).call("about", {})
      : (await client.callTool({ name: "about", arguments: {} })).structuredContent;
  const about = AboutResultSchema.parse(result).result;
  expect(about.dashboardUrl).toBe(new URL("/dashboard", fixture.server.url).href);
  expect(about.version).toBe(ServerSettings.version);
  expect(
    (await client.listTools()).tools.find((tool) => tool.name === "about")?.annotations
      ?.readOnlyHint,
  ).toBe(true);
});
test.each([{ workspaceId: "foreign" }, { dashboardUrl: "https://foreign.invalid" }])(
  "rejects caller-supplied about fields: %j",
  async (input) => {
    expect((await api(fixture.server.url, "about", input)).status).toBe(400);
    expect((await client.callTool({ name: "about", arguments: input })).isError).toBe(true);
  },
);
test.each(["/about", "/dashboard?view=about"])("denies revoked access to %s", async (path) => {
  expect(
    await changedGrants(
      fixture,
      "revoked",
      async () => (await fetch(new URL(path, fixture.server.url))).status,
    ),
  ).toBe(403);
});
test.each(["local", "jwt"])(
  "refuses unverifiable access and retains safe diagnostics: %s",
  async (mode) => {
    const result = await databaseFailureAbout(mode);
    const about = result.diagnostic;
    expect(result.status).toBe(500);
    expect(result.body).toEqual({ error: "INTERNAL_ERROR" });
    expect(JSON.stringify(result.body)).not.toContain("postgres://");
    expect(about.status).toBe("needs-attention");
    expect(about.checks.database.status).toBe("needs-attention");
    expect(JSON.stringify(about)).not.toContain("postgres://");
  },
);

test.each([false, true])(
  "shows About Titan in the browser, narrow=%s",
  async (narrow) => {
    const result = await aboutBrowser(fixture.server.url, narrow);
    expect(result.text).toContain(ServerSettings.version);
    expect(result.text).toContain("Database and access");
    expect(result.url).toBe(new URL("/dashboard", fixture.server.url).href);
    expect(result.errors).toEqual([]);
    expect(result.overflow).toBe(false);
  },
  15000,
);

test.each([false, true])(
  "reports failed activity exports after work failure=%s",
  async (failWork) => {
    const result = await activityFailureAbout(failWork);
    expect(result.shutdownErrors).toHaveLength(1);
    expect(result.shutdownErrors[0]).toBeInstanceOf(AggregateError);
    expect(result.exportFailed).toBe(true);
    expect(result.failures).toBe(3);
    expect(result.about.status).toBe("needs-attention");
    expect(result.about.checks.database.status).toBe("ready");
    expect(result.about.checks.activity.status).toBe("needs-attention");
    expect(JSON.stringify(result.about)).not.toContain("postgres://");
  },
);

test.each(["mcp", "sdk"])("denies a revoked caller's about request through %s", async (mode) => {
  expect(await revokedAbout(fixture, client, mode)).toBe(true);
});
