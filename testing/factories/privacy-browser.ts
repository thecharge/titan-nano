import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function privacyBrowser(base: URL, mode: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });
    const projectId = "10000000-0000-4000-8000-000000000033";
    const reader = "10000000-0000-4000-8000-000000000044";
    await page.goto(new URL(`/dashboard?kind=skill&projectId=${projectId}`, base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const form = page.locator("form[data-authoring]").last();
    await form.getByLabel("Title", { exact: true }).fill(`Private review ${mode}`);
    await form
      .getByLabel("Reader user IDs, one per line", { exact: true })
      .fill(mode === "duplicate-reader" ? `${reader}\n${reader}` : reader);
    await form
      .getByLabel("Project ID", { exact: true })
      .fill(mode === "invalid-project" ? "not-a-project-id" : projectId);
    await form.getByLabel("Reuse my exact copy if it exists", { exact: true }).check();
    const payload = JSON.parse(await form.locator('textarea[name="payload"]').inputValue());
    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().endsWith("/dashboard/catalog.create") &&
        response.request().method() === "POST",
    );
    await form.getByRole("button", { name: "Create a draft", exact: true }).click();
    const response = await responsePromise;
    await page.waitForLoadState();
    const location = new URL(page.url());
    if (mode === "saved") {
      await page.getByText("Edit this draft", { exact: true }).click();
      await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
      await page.screenshot({
        path: join(workspaceRoot, ".titan-delivery/documentation-stage/private-catalog.png"),
        fullPage: true,
      });
    }
    return {
      status: response.status(),
      payload,
      id: location.searchParams.get("id"),
      project: location.searchParams.get("projectId"),
    };
  } finally {
    await closeBrowser(browser);
  }
}
