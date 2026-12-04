import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function supportBrowser(base: URL, width: number) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const context = await browser.newContext({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors: string[] = [];
    const external: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => {
      if (new URL(route.request().url()).origin === base.origin) return route.continue();
      external.push(new URL(route.request().url()).origin);
      return route.abort();
    });
    await page.goto(new URL("/dashboard?view=about", base).href);
    await page.getByLabel("Title", { exact: true }).fill("Workflow page fails");
    await page.getByLabel("Details", { exact: true }).fill("token=synthetic-only");
    await page.getByLabel("Harness", { exact: true }).fill("Codex");
    await page.getByRole("button", { name: "Prepare report" }).click();
    const link = page.getByRole("link", { name: "Review on GitHub", exact: true });
    await link.waitFor();
    const href = await link.getAttribute("href");
    const body = await page.locator("main").textContent();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    const violations = (
      await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
    ).violations.map((entry) => entry.id);
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page.screenshot({
      path: join(
        workspaceRoot,
        `.titan-delivery/documentation-stage/report-a-problem-${width}.png`,
      ),
      fullPage: true,
    });
    return { body, href, errors, external, overflow, violations };
  } finally {
    await closeBrowser(browser);
  }
}
