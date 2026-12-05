import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function aboutBrowser(base: URL, narrow: boolean, installed = false) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: narrow ? 390 : 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/dashboard?view=about", base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const panel = page.getByRole("region", { name: "About Titan" });
    const text = await panel.textContent();
    const capabilities = await page
      .getByRole("region", { name: "Capabilities", exact: true })
      .textContent();
    const url = await panel.getByRole("link", { name: "Open the dashboard" }).getAttribute("href");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page.screenshot({
      path: join(
        workspaceRoot,
        `.titan-delivery/documentation-stage/${installed ? "installed-about" : "dashboard-about"}${narrow ? "-mobile" : ""}.png`,
      ),
      fullPage: true,
    });
    return { text, url, errors, overflow, capabilities };
  } finally {
    await closeBrowser(browser);
  }
}
