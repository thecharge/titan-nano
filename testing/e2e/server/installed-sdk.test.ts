import { afterAll, beforeAll, expect, test } from "bun:test";
import { scriptLanguages, templateFormats } from "../../factories/authoring.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { installedArtifactJourney } from "../../factories/installed-artifacts.ts";
import {
  installedAdmissionJourney,
  installedSdkAuthoring,
  installedSdkCall,
  installedSdkComponents,
  installedSdkContinuity,
  installedSdkPeople,
  installedSdkProjects,
  installedSdkReadme,
  installedSdkRenewal,
  installedSdkSettings,
  installedSdkSupport,
  installedSdkTypes,
  installedSdkWriters,
  removeSdkConsumer,
  sdkConsumerFixture,
} from "../../factories/installed-sdk.ts";
import { writableContents } from "../../factories/item-writers.ts";
import { serverFixture } from "../../factories/server.ts";

let server: Awaited<ReturnType<typeof serverFixture>>;
let consumer: Awaited<ReturnType<typeof sdkConsumerFixture>>;
let checkedArtifacts = 0;
let checkedInstalledCalls = 0;
let checkedContinuity = 0;
let checkedTypes = false;
beforeAll(async () => {
  server = await serverFixture();
  consumer = await sdkConsumerFixture();
}, 60000);
afterAll(async () => {
  await server?.close();
  await removeSdkConsumer(consumer);
});

test.each(["bun", "node"])("installed SDK calls Titan and streams through %s", async (runtime) => {
  expect(await installedSdkCall(consumer, runtime, server.server.url.origin)).toEqual({
    same: true,
    event: true,
  });
  checkedInstalledCalls++;
});

test.each(["bun", "node"])(
  "installed SDK checks every catalog writer through %s",
  async (runtime) => {
    expect(await installedSdkWriters(consumer, runtime)).toEqual(
      writableContents.map((content) => ({
        kind: content.kind,
        read: true,
        replay: true,
        event: true,
        sharing: "ACCESS_DENIED",
        refused: "NOT_FOUND",
      })),
    );
  },
  30000,
);

test.each(["bun", "node"])(
  "installed SDK observes shared request limits through %s",
  async (runtime) => {
    expect(await installedAdmissionJourney(consumer, runtime)).toEqual([
      "ok",
      "ok",
      "REQUEST_LIMIT",
    ]);
  },
);

test.each(["bun", "node"])("installed SDK renews a live task through %s", async (runtime) => {
  expect(await installedSdkRenewal(consumer, runtime, server.server.url.origin)).toEqual({
    extended: true,
    replay: true,
    attempts: 1,
    state: "awaiting-review",
  });
});
test.each(["bun", "node"])("runs the shipped SDK README example through %s", async (runtime) => {
  expect(await installedSdkReadme(consumer, runtime, server.server.url.origin)).toEqual({
    version: "0.2.0-alpha.1",
    dashboardUrl: new URL("/dashboard", server.server.url).href,
  });
});
test.each(["http://remote.invalid", "https://remote.invalid/private"])(
  "rejects an unsafe origin in the shipped README example: %s",
  async (origin) => {
    await expect(installedSdkReadme(consumer, "node", origin)).rejects.toThrow('"code": "custom"');
  },
);
test.each(["bun", "node"])(
  "installed SDK authors scripts and renders templates through %s",
  async (runtime) => {
    expect(await installedSdkAuthoring(consumer, runtime, server.server.url.origin)).toEqual({
      scripts: scriptLanguages,
      templates: templateFormats.map((format) => ({
        format,
        text: "Status: done / 2 / true",
        missing: 3,
      })),
    });
  },
);

test.each([
  { runtime: "bun", mode: "close" },
  { runtime: "bun", mode: "replay" },
  { runtime: "node", mode: "close" },
  { runtime: "node", mode: "replay" },
  { runtime: "bun", mode: "wire-crlf" },
  { runtime: "bun", mode: "wire-cr" },
  { runtime: "node", mode: "wire-crlf" },
  { runtime: "node", mode: "wire-cr" },
])("installed SDK resumes saved events: %j", async ({ runtime, mode }) => {
  expect(await installedSdkContinuity(consumer, runtime, mode)).toEqual({
    same: true,
    connections: 2,
    resumed: true,
  });
  checkedContinuity++;
});

test.each(["bun", "node"])("installed SDK prepares masked reports through %s", async (runtime) => {
  expect(await installedSdkSupport(consumer, runtime, server.server.url.origin)).toEqual({
    masked: true,
    unpublished: true,
    private: true,
  });
});

test("installed declarations typecheck without repository or Bun types", async () => {
  expect(await installedSdkTypes(consumer)).toBe("");
  checkedTypes = true;
});
test.each(["bun", "node"])("installed SDK manages checked settings through %s", async (runtime) => {
  expect(await installedSdkSettings(consumer, runtime, server.server.url.origin)).toEqual({
    same: true,
    preview: true,
    saved: true,
  });
});

test.each(["http://remote.invalid", "https://remote.invalid/private"])(
  "installed SDK rejects an unsafe origin: %s",
  async (origin) => {
    await expect(installedSdkCall(consumer, "node", origin)).rejects.toBeInstanceOf(Error);
  },
);

test.each([
  { runtime: "bun", scope: "user" },
  { runtime: "bun", scope: "project" },
  { runtime: "node", scope: "user" },
  { runtime: "node", scope: "project" },
])("installed SDK reads scoped artifact facts: $runtime $scope", async ({ runtime, scope }) => {
  expect(await installedArtifactJourney(consumer, runtime, scope, "ready")).toEqual({
    same: true,
    rootListed: true,
    artifact: true,
    bytes: 4,
    checksum: true,
    privateLocation: false,
    privateObject: false,
  });
  checkedArtifacts++;
});
test.each([
  { runtime: "bun", mode: "reader", code: "ACCESS_DENIED" },
  { runtime: "bun", mode: "linked", code: "INVALID_INPUT" },
  { runtime: "node", mode: "reader", code: "ACCESS_DENIED" },
  { runtime: "node", mode: "linked", code: "INVALID_INPUT" },
])("installed SDK refuses root approval: $runtime $mode", async ({ runtime, mode, code }) => {
  expect(await installedArtifactJourney(consumer, runtime, "user", mode)).toEqual({ code });
  checkedArtifacts++;
});

test("stages the SDK guide from checked installed consumers", async () => {
  expect(checkedArtifacts).toBe(8);
  expect(checkedInstalledCalls).toBe(2);
  expect(checkedContinuity).toBe(8);
  expect(checkedTypes).toBe(true);
  await stageGuide("installed-sdk-consumer", [
    "The scenario built and packed the SDK with bundled declarations.",
    "npm installed the package and pinned Zod from an isolated registry fixture.",
    "Clean Bun and Node consumers authored and read a skill through the server.",
    "Both consumers read its committed event through the event stream.",
    "Installed Bun and Node consumers resumed saved events after server replacement and stream closure. Repeated events did not reach the consumer twice.",
    "Installed consumers read carriage return line endings and comments beside saved events.",
    "Both installed consumers called capability discovery and found its available MCP tool. Installed declarations checked its typed input and output.",
    "TypeScript checked the installed declarations without repository or Bun types.",
    "Installed Bun and Node consumers registered user and project roots and read seeded artifact metadata. Replies hid folder paths and object keys.",
    "Both installed consumers refused reader approval and symbolic links. These cases did not upload or download file bytes.",
    "The fixture used PostgreSQL. It did not call an external provider.",
    "Titan's built-in private registry remains unimplemented.",
    "This scenario does not prove complete SDK, host, or product acceptance.",
  ]);
});

test.each(["bun", "node"])(
  "installed SDK authors every component type through %s",
  async (runtime) => {
    expect(await installedSdkComponents(consumer, runtime, server.server.url.origin)).toEqual([
      { type: "api", same: true, found: true },
      { type: "mcp-http", same: true, found: true },
      { type: "mcp-stdio", same: true, found: true },
      { type: "script", same: true, found: true },
    ]);
  },
);

test.each(["bun", "node"])(
  "installed SDK manages members and their stream through %s",
  async (runtime) => {
    expect(await installedSdkPeople(consumer, runtime, server.server.url.origin)).toEqual({
      version: 2,
      role: "reader",
      history: [2, 1],
      page: 1,
      event: true,
      replay: true,
      conflict: "REVISION_CONFLICT",
    });
  },
);

test.each(["bun", "node"])(
  "installed SDK manages isolated project spaces through %s",
  async (runtime) => {
    expect(await installedSdkProjects(consumer, runtime, server.server.url.origin)).toEqual({
      version: 2,
      updated: 2,
      history: [2, 1],
      page: 1,
      people: true,
      replay: true,
      selected: true,
      isolated: true,
      listed: true,
      contextHistory: [2, 1],
      released: true,
      hidden: "NOT_FOUND",
      cleared: "NOT_FOUND",
      stale: "REVISION_CONFLICT",
      event: true,
    });
  },
);
