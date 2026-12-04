import { afterAll, beforeAll, expect, test } from "bun:test";
import { accessibilityCases } from "../../factories/accessibility.ts";
import { accessibilityAudit } from "../../factories/browser-process.ts";
import { nativeDashboardProcess } from "../../factories/dashboard-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
const reports: Awaited<ReturnType<typeof accessibilityAudit>>[] = [];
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

test.each(accessibilityCases)(
  "checks accessibility in $view / $theme / $width",
  async ({ view, theme, width }) => {
    const result = await accessibilityAudit(
      native.url,
      view,
      theme === "dark",
      width,
      fixture.identity.identityId,
    );
    expect(result.violations).toEqual([]);
    expect(Object.values(result.keyboard)).toEqual([
      true,
      true,
      true,
      true,
      true,
      true,
      true,
      true,
    ]);
    expect(result.faults).toEqual(["button-name", "color-contrast"]);
    expect(result.reflow).toBe(true);
    expect(result.rules).toBeGreaterThan(10);
    reports.push(result);
  },
  20000,
);

test("generates the accessibility guide after browser checks", async () => {
  expect(reports).toHaveLength(accessibilityCases.length);
  expect(reports.flatMap((report) => report.violations)).toEqual([]);
  await stageGuide("dashboard-accessibility", [
    `Chrome checked ${accessibilityCases.length} page, theme, and width combinations with axe-core.`,
    "All scanned pages had no reported violations. Each scan opened the available editors and details.",
    "Keyboard checks covered skip links, menu focus, pause controls, and workflow row focus.",
    "Each fault check caught an unnamed button and text with poor contrast.",
    "Screen reader checks, text spacing, and user testing remain open. This is not a full conformance report.",
  ]);
});
