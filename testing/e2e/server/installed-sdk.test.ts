import { afterAll, beforeAll, expect, test } from "bun:test";
import { scriptLanguages, templateFormats } from "../../factories/authoring.ts";
import { stageGuide } from "../../factories/documentation.ts";
import {
  installedAdmissionJourney,
  installedSdkAuthoring,
  installedSdkCall,
  installedSdkComponents,
  installedSdkContinuity,
  installedSdkPeople,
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
beforeAll(async () => {
  server = await serverFixture();
  consumer = await sdkConsumerFixture();
}, 60000);
afterAll(async () => {
  await server?.server.stop(true);
  await server?.telemetry.shutdown();
  await server?.database.close();
  await removeSdkConsumer(consumer);
});

test.each(["bun", "node"])("installed SDK calls Titan and streams through %s", async (runtime) => {
  expect(await installedSdkCall(consumer, runtime, server.server.url.origin)).toEqual({
    same: true,
    event: true,
  });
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

test("stages the SDK guide from checked installed consumers", async () => {
  expect(await installedSdkCall(consumer, "bun", server.server.url.origin)).toEqual({
    same: true,
    event: true,
  });
  expect(await installedSdkCall(consumer, "node", server.server.url.origin)).toEqual({
    same: true,
    event: true,
  });
  expect(await installedSdkTypes(consumer)).toBe("");
  expect(await installedSdkContinuity(consumer, "bun", "wire-crlf")).toEqual({
    same: true,
    connections: 2,
    resumed: true,
  });
  expect(await installedSdkContinuity(consumer, "node", "wire-cr")).toEqual({
    same: true,
    connections: 2,
    resumed: true,
  });
  await stageGuide("installed-sdk-consumer", [
    "The scenario built and packed the SDK with bundled declarations.",
    "npm installed the package and pinned Zod from an isolated registry fixture.",
    "Clean Bun and Node consumers authored and read a skill through the server.",
    "Both consumers read its committed event through the event stream.",
    "Installed Bun and Node consumers resumed saved events after server replacement and stream closure. Repeated events did not reach the consumer twice.",
    "Installed consumers read carriage return line endings and comments beside saved events.",
    "Both installed consumers called capability discovery and found its available MCP tool. Installed declarations checked its typed input and output.",
    "TypeScript checked the installed declarations without repository or Bun types.",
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
