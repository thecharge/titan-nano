import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function runBrowser(base: URL, width: number) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const context = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await context.newPage();
    await page.goto(new URL("/dashboard?view=runs", base).href);
    await page
      .getByLabel("Work brief", { exact: true })
      .fill("Use the saved workflow to build and check this change.");
    await page.getByRole("button", { name: "Start workflow", exact: true }).click();
    await page.waitForURL(/view=runs&id=/);
    await page.getByRole("button", { name: "Claim task", exact: true }).click();
    await page.getByRole("button", { name: "Extend claim", exact: true }).click();
    await page
      .getByLabel("Work result or failure details", { exact: true })
      .fill("Ran the focused tests. The result remains a harness report awaiting review.");
    await page.getByRole("button", { name: "Save result", exact: true }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const selected = page.getByRole("region", { name: "Selected workflow run" });
    const audit = selected.getByRole("region", { name: "Run audit log" });
    const result = {
      reported: await selected.getByText("reported", { exact: true }).count(),
      ready: await selected.getByRole("button", { name: "Claim task", exact: true }).count(),
      blocked: await selected.getByRole("button", { name: "Save result", exact: true }).count(),
      audit: await audit.locator("li strong").allTextContents(),
      auditTimes: await audit.locator("li time[datetime]").count(),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      violations: (
        await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
          .analyze()
      ).violations.map((violation) => violation.id),
    };
    if (width === 1100) {
      await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
      await page.screenshot({
        path: join(workspaceRoot, ".titan-delivery/documentation-stage/workflow-runs.png"),
        fullPage: true,
      });
    }
    return result;
  } finally {
    await closeBrowser(browser);
  }
}
