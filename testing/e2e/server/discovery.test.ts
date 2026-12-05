import { afterAll, beforeAll, expect, test } from "bun:test";
import {
  AuthOperations,
  AuthTools,
  McpToolName,
  OperationName,
  PeopleOperations,
  PeopleTools,
  RunOperations,
  RunTools,
} from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { aboutBrowser } from "../../factories/browser-process.ts";
import { discoveryContracts, discoveryResult, discoveryToggle } from "../../factories/discovery.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { api, changedGrants, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(["get", "api", "mcp", "sdk"])(
  "discovers the same live registry through %s",
  async (transport) => {
    const result = (await discoveryResult(fixture.server.url, transport)).result;
    expect(result.capabilities.map((entry) => entry.tool).sort()).toEqual(
      [
        ...Object.values(McpToolName),
        ...Object.values(RunTools),
        ...Object.values(PeopleTools),
        ...Object.values(AuthTools),
      ].sort(),
    );
    expect(result.total).toBe(
      Object.keys(OperationName).length +
        Object.keys(RunOperations).length +
        Object.keys(PeopleOperations).length +
        Object.keys(AuthOperations).length,
    );
    expect(result.nextOffset).toBeNull();
    expect(result.capabilities.every((entry) => entry.available)).toBe(true);
    const contracts = await discoveryContracts(fixture.server.url, result);
    expect(contracts.tools).toEqual(result.capabilities.map((entry) => entry.tool).sort());
    expect(contracts.matching).toBe(true);
    expect(contracts.discoveryId).toBe("capabilities.info");
    expect(contracts.parameters).toHaveLength(3);
    expect(result.limits).toContain("unfinished");
  },
);

test.each([true, false])("reflects current skill discovery switch: %s", async (enabled) => {
  const result = await discoveryToggle(fixture, enabled);
  const skills = result.result.capabilities.filter((entry) =>
    entry.operation.startsWith("skills."),
  );
  expect(skills).toHaveLength(2);
  expect(skills.every((entry) => entry.enabled === enabled && entry.available === enabled)).toBe(
    true,
  );
});

test.each(["catalog", "skills"])("filters and pages discovery: %s", async (search) => {
  const client = new TitanClient({ origin: fixture.server.url.origin });
  const first = await client.call("capabilities.list", { search, limit: 1 });
  expect(first.result.capabilities).toHaveLength(1);
  expect(first.result.nextOffset).toBe(1);
  const next = await client.call("capabilities.list", { search, limit: 1, offset: 1 });
  expect(next.result.capabilities[0]?.operation).not.toBe(first.result.capabilities[0]?.operation);
});

test.each(["?search=skills&limit=1&offset=0", "?search=catalog&limit=1&offset=1"])(
  "pages GET discovery: %s",
  async (query) => {
    const response = await fetch(new URL(`/capabilities${query}`, fixture.server.url));
    expect(response.status).toBe(200);
    expect((await response.json()).result.capabilities).toHaveLength(1);
  },
);

test.each(["?limit=101", "?offset=-1", "?unknown=true", "?limit=not-a-number"])(
  "rejects invalid GET discovery: %s",
  async (query) => {
    expect((await fetch(new URL(`/capabilities${query}`, fixture.server.url))).status).toBe(400);
  },
);

test.each([{ limit: 101 }, { offset: -1 }, { unknown: true }, { search: "x".repeat(101) }])(
  "rejects invalid discovery input: %j",
  async (input) => {
    expect((await api(fixture.server.url, "capabilities.list", input)).status).toBe(400);
  },
);

test.each(["get", "sdk"])("shows reader limits with current grants: %s", async (transport) => {
  await changedGrants(fixture, "reader", async () => {
    const result = await discoveryResult(fixture.server.url, transport);
    expect(
      result.result.capabilities.find((entry) => entry.operation === "catalog.create")?.permitted,
    ).toBe(false);
    expect(
      result.result.capabilities.find((entry) => entry.operation === "settings.read")?.available,
    ).toBe(false);
    expect(
      result.result.capabilities.find((entry) => entry.operation === "skills.read")?.available,
    ).toBe(true);
  });
});

test.each(["/capabilities", "/dashboard?view=about"])(
  "refuses discovery after access removal: %s",
  async (path) => {
    await changedGrants(fixture, "revoked", async () => {
      expect((await fetch(new URL(path, fixture.server.url))).status).toBe(403);
    });
  },
);

test.each(["https://outside.example", "http://localhost:9000"])(
  "refuses foreign origins: %s",
  async (origin) => {
    expect(
      (await fetch(new URL("/capabilities", fixture.server.url), { headers: { origin } })).status,
    ).toBe(403);
  },
);

test.each([false, true])(
  "shows capability discovery in the browser, narrow=%s",
  async (narrow) => {
    const result = await aboutBrowser(fixture.server.url, narrow);
    expect(result.capabilities).toContain("capabilities_list");
    expect(result.capabilities).toContain("Available");
    expect(result.errors).toEqual([]);
    expect(result.overflow).toBe(false);
  },
  20000,
);

test("shows capabilities in About and generates the checked discovery guide", async () => {
  const response = await fetch(new URL("/dashboard?view=about", fixture.server.url));
  const html = await response.text();
  expect(response.status).toBe(200);
  expect(html).toContain('aria-label="Capabilities"');
  expect(html).toContain("capabilities_list");
  expect(html).toContain('href="/capabilities"');
  await stageGuide("capability-discovery", [
    "Real PostgreSQL, HTTP, MCP, and SDK calls returned the same registered tools and API contracts.",
    "Tests checked live switches, reader limits, removed access, invalid inputs, pagination, and foreign origins.",
    "The About page showed the registered operations. Full workflow execution remains unfinished.",
  ]);
});
