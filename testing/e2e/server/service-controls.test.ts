import { afterAll, beforeAll, expect, test } from "bun:test";
import { ErrorCode, EventSettings } from "@titan/constants";
import { serviceControlsBrowser } from "../../factories/browser-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { serverFixture } from "../../factories/server.ts";
import {
  committedRetry,
  disabledEventStream,
  featureCases,
  featureJourney,
  versionRequest,
} from "../../factories/service-controls.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(featureCases)(
  "applies feature switches without restart: $key / $transport",
  async ({ key, transport }) => {
    const result = await featureJourney(fixture, key, transport);
    expect(result.disabled).toBe(ErrorCode.unavailable);
    expect(result.enabled).toBe("ok");
    expect(result.preserved).toBe(true);
  },
);

test.each(["/api/v1/catalog.list", "/api/catalog.list"])(
  "keeps checked API routes: %s",
  async (path) => {
    const result = await versionRequest(fixture.server.url, path, "1");
    expect(result.status).toBe(200);
    expect(result.version).toBe("1");
    expect(result.body).toHaveProperty("result");
  },
);

test.each([
  { path: "/api/v2/catalog.create", version: "2" },
  { path: "/api/v1/catalog.create", version: "99" },
])(
  "refuses unsupported API versions before dispatch: $path / $version",
  async ({ path, version }) => {
    const result = await versionRequest(fixture.server.url, path, version);
    expect(result.status).toBe(400);
    expect(result.body.error).toBe(ErrorCode.apiVersion);
  },
);

test.each([1, 2])("retries a committed write after lost replies: %s", async (lost) => {
  const result = await committedRetry(fixture, lost);
  expect(result.requests).toBe(lost + 1);
  expect(result.records).toBe(1);
  expect(new Set(result.bodies).size).toBe(1);
  expect(result.result.result.revision).toBe(1);
});

test("generates the feature and API version guide after checked operations", async () => {
  await stageGuide("service-controls", [
    "Real PostgreSQL and API, MCP, and SDK clients checked feature switches without restarting Titan.",
    "The checked API version is 1. Unsupported versions were refused before dispatch.",
  ]);
});

test("closes an active event stream when event delivery is disabled", async () => {
  const result = await disabledEventStream(fixture);
  expect(result.ended).toBe(true);
  expect(result.output).toContain(EventSettings.failed);
});

test("renders the checked control guide with code and a diagram", async () => {
  const result = await serviceControlsBrowser(fixture.server.url);
  expect(result.body).toContain("Feature switches and API versions");
  expect(result.diagrams).toBeGreaterThan(0);
  expect(result.code).toBeGreaterThan(0);
  expect(result.width.actual).toBeLessThanOrEqual(result.width.viewport);
  expect(result.errors).toEqual([]);
}, 20000);
