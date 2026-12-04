import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export const dashboardPerformanceCases = [
  { kind: "skill", oversized: false, width: 1440 },
  { kind: "workflow", oversized: false, width: 390 },
  { kind: "skill", oversized: true, width: 390 },
  { kind: "workflow", oversized: true, width: 1440 },
];

export async function dashboardPerformance(
  base: URL,
  kind: string,
  oversized: boolean,
  width: number,
) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    const session = await page.context().newCDPSession(page);
    await session.send("Performance.enable");
    await page.goto(new URL(`/dashboard?kind=${kind}`, base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const form = page.locator("form[data-authoring]").last();
    if (kind === "workflow")
      await form.getByRole("button", { name: "Add step", exact: true }).click();
    await form.getByText("Advanced JSON", { exact: true }).click();
    const editor = form.locator('textarea[name="payload"]');
    await session.send("HeapProfiler.collectGarbage");
    const before = await session.send("Performance.getMetrics");
    const started = performance.now();
    await editor.evaluate((node, large) => {
      const field = node as HTMLTextAreaElement;
      const input = JSON.parse(field.value);
      for (let index = 0; index < 60; index++) {
        if (input.content.kind === "skill") input.content.instructions = `Review **edit ${index}**`;
        else input.content.steps[0].key = `step${index}`;
        field.value = (large ? " ".repeat(25000) : "") + JSON.stringify(input);
        field.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }, oversized);
    const preview = form.locator("[data-content-preview]");
    if (oversized)
      await preview
        .getByText("This draft is too large for a live preview. You can still edit and save it.", {
          exact: true,
        })
        .waitFor();
    else
      await preview
        .getByText(kind === "skill" ? "edit 59" : "step59", { exact: false })
        .first()
        .waitFor();
    const elapsedMs = performance.now() - started;
    await session.send("HeapProfiler.collectGarbage");
    const after = await session.send("Performance.getMetrics");
    const metricsBefore = Object.fromEntries(
      before.metrics.map((entry) => [entry.name, entry.value]),
    );
    const metricsAfter = Object.fromEntries(
      after.metrics.map((entry) => [entry.name, entry.value]),
    );
    const report = {
      kind,
      oversized,
      width,
      edits: 60,
      browser: browser.version(),
      host: process.platform,
      elapsedMs,
      taskSeconds: (metricsAfter.TaskDuration ?? 0) - (metricsBefore.TaskDuration ?? 0),
      retainedHeapBytes: (metricsAfter.JSHeapUsedSize ?? 0) - (metricsBefore.JSHeapUsedSize ?? 0),
      nodeGrowth: (metricsAfter.Nodes ?? 0) - (metricsBefore.Nodes ?? 0),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
      previewLimited: (await preview.textContent())?.includes("too large") ?? false,
      diagrams: await preview.locator("svg").count(),
    };
    const directory = join(workspaceRoot, ".titan-delivery/performance");
    await mkdir(directory, { recursive: true });
    await writeFile(join(directory, `dashboard-${kind}-${oversized}.json`), JSON.stringify(report));
    return report;
  } finally {
    await closeBrowser(browser);
  }
}
