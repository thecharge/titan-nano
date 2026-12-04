import { afterAll, beforeAll, expect, test } from "bun:test";
import { dashboardPerformance, performanceGuideBrowser } from "../../factories/browser-process.ts";
import { dashboardPerformanceCases } from "../../factories/dashboard-performance.ts";
import { nativeDashboardProcess } from "../../factories/dashboard-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { serverFixture } from "../../factories/server.ts";

const reports: Awaited<ReturnType<typeof dashboardPerformance>>[] = [];
let fixture: Awaited<ReturnType<typeof serverFixture>>;
let native: Awaited<ReturnType<typeof nativeDashboardProcess>>;
beforeAll(async () => {
  fixture = await serverFixture();
  await fixture.server.stop(true);
  native = await nativeDashboardProcess(fixture.identity);
});
afterAll(async () => {
  await native.stop();
  await fixture.telemetry.shutdown();
  await fixture.database.close();
});
test.each(dashboardPerformanceCases)(
  "measures repeated $kind edits with oversized=$oversized",
  async ({ kind, oversized, width }) => {
    const result = await dashboardPerformance(native.url, kind, oversized, width);
    reports.push(result);
    expect(result.overflow).toBe(false);
    expect(result.previewLimited).toBe(oversized);
    expect(result.diagrams).toBeLessThanOrEqual(1);
    expect(result.retainedHeapBytes).toBeLessThan(33554432);
    expect(result.nodeGrowth).toBeLessThan(1000);
    expect(result.taskSeconds).toBeLessThan(3);
  },
  20000,
);

test("generates the dashboard resource guide after passing cases", async () => {
  expect(reports).toHaveLength(dashboardPerformanceCases.length);
  await stageGuide(
    "dashboard-performance",
    reports.map(
      (result) =>
        `- ${result.kind}, oversized=${result.oversized}, width=${result.width}: browser task ${result.taskSeconds.toFixed(3)} s, retained heap growth ${result.retainedHeapBytes} bytes, DOM growth ${result.nodeGrowth}, elapsed ${result.elapsedMs.toFixed(1)} ms. Chrome ${result.browser} on ${result.host}.`,
    ),
  );
  const guide = await performanceGuideBrowser(native.url);
  expect(guide.diagrams).toBe(1);
  expect(guide.code).toBeGreaterThan(0);
  expect(guide.errors).toEqual([]);
});
