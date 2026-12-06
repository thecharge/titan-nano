import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";

export async function artifactRootBrowser(
  base: URL,
  narrow: boolean,
  directory: string,
  projectId: string | null,
  refused: boolean,
) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: narrow ? 390 : 1440, height: 1000 } });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/dashboard?view=artifacts", base).href);
    await page.request.post(new URL("/api/v1/projects.select", base).href, {
      data: { requestKey: "browser-scope", expectedRevision: 0, projectId },
    });
    await page.reload();
    const editor = page.getByRole("region", { name: "Register artifact folder" });
    await editor.getByLabel("Local folder", { exact: true }).fill(directory);
    const response = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" &&
        response.url().includes("/dashboard/artifacts.roots.register"),
    );
    await editor.getByRole("button", { name: "Register artifact folder" }).click();
    const status = (await response).status();
    if (!refused) await page.waitForURL(/rootId=/);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const text = await page.locator("main").textContent();
    const saved = refused
      ? null
      : JSON.parse(
          (await page
            .getByRole("region", { name: "Artifact details" })
            .locator("code")
            .textContent()) ?? "null",
        );
    return {
      status,
      rootId: new URL(page.url()).searchParams.get("rootId"),
      scope: saved?.scope ?? null,
      privateLocation: (text ?? "").includes(directory),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      errors,
    };
  } finally {
    await closeBrowser(browser);
  }
}

export async function artifactMetadataBrowser(
  base: URL,
  narrow: boolean,
  id: string,
  rootId: string,
  projectId: string | null,
) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: narrow ? 390 : 1440, height: 1000 } });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/dashboard?view=artifacts", base).href);
    await page.request.post(new URL("/api/v1/projects.select", base).href, {
      data: { requestKey: "browser-scope", expectedRevision: 0, projectId },
    });
    await page.reload();
    await page.getByLabel("Search artifacts", { exact: true }).fill("Review");
    await page.getByRole("button", { name: "Search artifacts" }).click();
    await page.getByRole("link", { name: "Review notes", exact: true }).click();
    const selected = new URL(page.url()).searchParams.get("id") === id;
    const metadata = await page.getByRole("region", { name: "Artifact details" }).textContent();
    await page.getByLabel("Revision", { exact: true }).fill("1");
    await page.getByRole("button", { name: "Read revision" }).click();
    await page.waitForURL(/revision=1/);
    await page.getByRole("link", { name: rootId, exact: true }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const root = await page.getByRole("region", { name: "Artifact details" }).textContent();
    return {
      selected,
      metadata,
      root,
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth),
      errors,
    };
  } finally {
    await closeBrowser(browser);
  }
}
