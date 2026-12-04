import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function peopleBrowser(base: URL, narrow: boolean) {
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
    await page.goto(new URL("/dashboard?view=people", base).href);
    const panel = page.getByRole("region", { name: "Member editor" });
    await panel.getByLabel("Name", { exact: true }).fill("Shared review member");
    await panel.getByLabel("Role", { exact: true }).selectOption("editor");
    await panel.getByRole("button", { name: "Save member" }).click();
    await page.waitForURL(/view=people&id=/);
    const id = new URL(page.url()).searchParams.get("id");
    const created = await page.getByRole("region", { name: "People and access" }).textContent();
    await panel.getByLabel("Role", { exact: true }).selectOption("reader");
    await panel.getByLabel("Access", { exact: true }).selectOption("false");
    await panel.getByRole("button", { name: "Save member" }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    await page.getByText("Saved member version 2", { exact: true }).waitFor();
    const updated = await page.getByRole("region", { name: "People and access" }).textContent();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page.screenshot({
      path: join(
        workspaceRoot,
        `.titan-delivery/documentation-stage/dashboard-people${narrow ? "-mobile" : ""}.png`,
      ),
      fullPage: true,
    });
    return { id, created, updated, overflow, errors };
  } finally {
    await closeBrowser(browser);
  }
}
