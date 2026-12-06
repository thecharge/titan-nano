import { afterAll, beforeAll, expect, test } from "bun:test";
import {
  documentationBrowser,
  invalidWorkflowBrowser,
  richDashboardJourney,
} from "../../factories/browser-process.ts";
import { stageDashboardGuide } from "../../factories/dashboard-guide.ts";
import { nativeDashboardProcess } from "../../factories/dashboard-process.ts";
import { tamperedDocumentation } from "../../factories/dashboard-tamper.ts";
import { closeFixtureResources } from "../../factories/fixture-cleanup.ts";
import { leaseProofCommand, stageLeaseProofGuide } from "../../factories/lease-proof.ts";
import { changedGrants, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
let native: Awaited<ReturnType<typeof nativeDashboardProcess>>;
let checkedAuthors = 0;
beforeAll(async () => {
  const report = await leaseProofCommand();
  await stageLeaseProofGuide(report.sourceHash);
}, 90000);
beforeAll(async () => {
  fixture = await serverFixture();
  await fixture.server.stop(true);
  native = await nativeDashboardProcess(fixture.identity);
}, 10000);
afterAll(async () => {
  await closeFixtureResources([() => native?.stop(), () => fixture?.close()]);
});

test.each([
  { kind: "skill", diagram: 0, notes: 1, code: 1 },
  { kind: "persona", diagram: 0, notes: 1, code: 1 },
  { kind: "knowledge", diagram: 0, notes: 1, code: 1 },
  { kind: "workflow", diagram: 1, notes: 0, code: 0 },
])(
  "authors $kind with named fields and a readable preview",
  async ({ kind, diagram, notes, code }) => {
    const result = await richDashboardJourney(native.url, kind);
    expect(result.record.content.kind).toBe(kind);
    expect(result.record.content.title).toBe(`Documented ${kind}`);
    expect(result.errors).toEqual([]);
    expect(result.jsonHighlight).toBeGreaterThan(0);
    expect(result.jsonText).toBe(result.jsonInput);
    expect(result.updated.revision).toBe(2);
    expect(result.updated.content.title).toEndWith(" edited");
    expect(result.retired.state).toBe("retired");
    expect(result.diagram).toBe(diagram);
    expect(result.notes).toBe(notes);
    expect(result.bold).toBeGreaterThan(0);
    expect(result.highlighted).toBeGreaterThanOrEqual(code);
    checkedAuthors++;
  },
  20000,
);

test.each([false, true])(
  "reads generated documentation in a browser with narrow=%s",
  async (narrow) => {
    expect(checkedAuthors).toBe(4);
    await stageDashboardGuide("Chrome local documentation browser");
    const result = await documentationBrowser(native.url, narrow);
    expect(result.body).toContain("Use the Titan dashboard");
    expect(result.body).toContain("Test results");
    expect(result.diagrams).toBeGreaterThan(0);
    expect(result.code).toBeGreaterThan(0);
    expect(result.images.length).toBeGreaterThanOrEqual(4);
    expect(result.images.every(Boolean)).toBe(true);
    expect(result.width.actual).toBeLessThanOrEqual(result.width.viewport);
    expect(result.errors).toEqual([]);
  },
  20000,
);

test.each(["output", "input"])("refuses changed generated documentation: %s", async (part) => {
  const result = await tamperedDocumentation(fixture, part);
  expect(result.body).toContain("This guide is not ready");
  expect(result.body).not.toContain("Forged success");
  expect(result.imageStatus).toBe(404);
});

test.each([false, true])(
  "reads the generated lease guide with narrow=%s",
  async (narrow) => {
    const result = await documentationBrowser(native.url, narrow, "Check the lease rule");
    expect(result.body).toContain("The formal check proves required properties");
    expect(result.body).toContain("Five weakened rules failed");
    expect(result.body).toContain("bun run check:formal");
    expect(result.diagrams).toBeGreaterThan(0);
    expect(result.code).toBeGreaterThan(0);
    expect(result.width.actual).toBeLessThanOrEqual(result.width.viewport);
    expect(result.errors).toEqual([]);
  },
  20000,
);

test.each(["/dashboard?view=docs", "/dashboard-images/dashboard-skill.png"])(
  "denies revoked documentation access: %s",
  async (path) => {
    expect(
      await changedGrants(
        fixture,
        "revoked",
        async () => (await fetch(new URL(path, native.url))).status,
      ),
    ).toBe(403);
  },
);

test.each([
  "/dashboard-images/private.png",
  `/dashboard-images/${encodeURIComponent("../private.png")}`,
])("refuses unregistered assets: %s", async (path) => {
  expect((await fetch(new URL(path, native.url))).status).toBe(404);
});

test.each(["missing", "cycle"])(
  "rejects invalid workflow authoring: %s",
  async (mode) => {
    const result = await invalidWorkflowBrowser(native.url, mode);
    expect(result.status).toBe(400);
    expect(result.alert).toContain("INVALID_DEPENDENCIES");
    expect(result.records).toEqual([]);
  },
  10000,
);
