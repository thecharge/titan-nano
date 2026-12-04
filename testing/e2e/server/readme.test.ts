import { afterAll, beforeAll, expect, test } from "bun:test";
import { ServerSettings } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { projectReadmeBrowser } from "../../factories/browser-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import {
  acceptedReadmeText,
  currentReadme,
  nonAsciiCopy,
  readmeInput,
  readmeReferenceCases,
  readmeTextCases,
  unknownReadmeGuides,
} from "../../factories/readme.ts";
import { mcpClient, serverFixture } from "../../factories/server.ts";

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

test.each(readmeTextCases)("checks plain README characters: %#", ({ text, accepted }) => {
  expect(acceptedReadmeText(text)).toBe(accepted);
});

test("keeps Titan messages and guide inputs free of decorative Unicode", async () => {
  expect(await nonAsciiCopy()).toEqual([]);
});

test("keeps the main page equal to its checked source input", async () => {
  expect(await currentReadme()).toBe(await readmeInput());
  expect(await unknownReadmeGuides(await readmeInput())).toEqual([]);
});

test.each(readmeReferenceCases)(
  "checks README guide references: %#",
  async ({ text, accepted }) => {
    expect((await unknownReadmeGuides(text)).length === 0).toBe(accepted);
  },
);

test("executes the product page API quickstart", async () => {
  const contract = await fetch(new URL("/openapi.json", fixture.server.url));
  expect(contract.status).toBe(200);
  expect(await contract.json()).toHaveProperty("openapi");
  const response = await fetch(new URL("/api/catalog.list", fixture.server.url), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ kind: "skill", limit: 20 }),
  });
  expect(response.status).toBe(200);
  expect(await response.json()).toHaveProperty("result");
});

test("generates the main page from checked text and the running server", async () => {
  const source = await readmeInput();
  expect(acceptedReadmeText(source)).toBe(true);
  const about = await new TitanClient({ origin: fixture.server.url.origin }).call("about", {});
  expect(about.result.version).toBe(ServerSettings.version);
  expect(about.result.dashboardUrl).toBe(new URL("/dashboard", fixture.server.url).href);
  const tools = await client.listTools();
  expect(tools.tools.map((tool) => tool.name)).toContain("skills_list");
  expect(tools.tools.map((tool) => tool.name)).toContain("skills_read");
  const skillList = await client.callTool({ name: "skills_list", arguments: {} });
  expect(skillList.isError).not.toBe(true);
  const dashboard = await fetch(new URL("/dashboard", fixture.server.url));
  expect(dashboard.status).toBe(200);
  expect(await dashboard.text()).toContain("Radoslav Sandov");
  await stageGuide("project-readme", []);
});

test.each([false, true])(
  "renders the main page and both diagrams, narrow=%s",
  async (narrow) => {
    const result = await projectReadmeBrowser(fixture.server.url, narrow);
    expect(result.errors).toEqual([]);
    expect(result.diagrams).toBe(2);
    expect(result.body).toContain("V2 is under development.");
    expect(result.width.actual).toBeLessThanOrEqual(result.width.viewport);
  },
  15000,
);
