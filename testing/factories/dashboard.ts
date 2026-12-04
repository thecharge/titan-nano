import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { McpToolName, OperationName } from "@titan/constants";
import { CatalogResultSchema } from "@titan/types";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { stageGuide } from "./documentation.ts";
import { workspaceRoot } from "./paths.ts";
import { api, mcpClient } from "./server-client.ts";

export async function dashboardJourney(base: URL, kind: string, narrow: boolean) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  const client = await mcpClient(base);
  try {
    const page = await browser.newPage({
      viewport: narrow ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
      colorScheme: narrow ? "dark" : "light",
      reducedMotion: "reduce",
    });
    await page.goto(new URL(`/dashboard?kind=${kind}`, base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const title = `Review ${kind}`;
    await page
      .locator("form[data-authoring]")
      .last()
      .getByText("Advanced JSON", { exact: true })
      .click();
    const field = page.getByLabel("Create a draft", { exact: true });
    const create = JSON.parse(await field.inputValue());
    create.content.title = title;
    await field.fill(JSON.stringify(create));
    await page.getByRole("button", { name: "Create a draft", exact: true }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const id = new URL(page.url()).searchParams.get("id");
    const called = await client.callTool({
      name: McpToolName[OperationName.get],
      arguments: { id },
    });
    const created = CatalogResultSchema.parse(called.structuredContent).result;
    await page.getByText("Edit this draft", { exact: true }).click();
    await page
      .locator("form[data-authoring]")
      .first()
      .getByText("Advanced JSON", { exact: true })
      .click();
    const edit = page.getByLabel("Save a new version", { exact: true });
    const update = JSON.parse(await edit.inputValue());
    update.content.title = `${title} edited`;
    await edit.fill(JSON.stringify(update));
    await page.getByRole("button", { name: "Save a new version", exact: true }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const updated = CatalogResultSchema.parse(
      await (await api(base, OperationName.get, { id })).json(),
    ).result;
    const selected = page.locator(".row.selected");
    const recordDetails = selected.locator(".record-details");
    const componentState = {
      selectedTitle: await selected
        .getByRole("link", { name: `${title} edited`, exact: true })
        .getAttribute("aria-current"),
      detailsClosed: (await recordDetails.getAttribute("open")) === null,
      idHidden: !(await recordDetails.getByText(created.id, { exact: true }).isVisible()),
      noticeClosed: (await page.locator("details.notice").getAttribute("open")) === null,
    };
    await recordDetails.getByText("Record details", { exact: true }).click();
    const revealedId = await recordDetails.getByText(created.id, { exact: true }).isVisible();
    await recordDetails.getByText("Record details", { exact: true }).click();
    const width = await page.evaluate(() => ({
      actual: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    const directory = join(workspaceRoot, ".titan-delivery/documentation-stage");
    await mkdir(directory, { recursive: true });
    await page.screenshot({
      path: join(directory, narrow ? "dashboard-dark-mobile.png" : "dashboard-light.png"),
      fullPage: true,
    });
    await page.locator("summary").filter({ hasText: "Archive this item" }).click();
    await page.getByRole("button", { name: "Archive this item", exact: true }).click();
    const retired = CatalogResultSchema.parse(
      await (await api(base, OperationName.get, { id, revision: 3 })).json(),
    ).result;
    return {
      created,
      updated,
      retired,
      width,
      componentState,
      revealedId,
      version: browser.version(),
    };
  } finally {
    await client.close();
    await closeBrowser(browser);
  }
}

export async function staleDashboardFixture(base: URL, title: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const create = await api(base, OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: { kind: "skill", title, instructions: "Check the saved results.", dependencies: [] },
    });
    const record = CatalogResultSchema.parse(await create.json()).result;
    const page = await browser.newPage();
    await page.goto(new URL(`/dashboard?kind=skill&id=${record.id}`, base).href);
    await api(base, OperationName.update, {
      id: record.id,
      expectedRevision: 1,
      requestKey: crypto.randomUUID(),
      content: { ...record.content, title: `${title} newer` },
    });
    await page.getByText("Edit this draft", { exact: true }).click();
    const response = page.waitForResponse((response) =>
      response.url().endsWith("/dashboard/catalog.update"),
    );
    await page.getByRole("button", { name: "Save a new version", exact: true }).click();
    return {
      status: (await response).status(),
      alert: await page.getByRole("alert").textContent(),
      record: CatalogResultSchema.parse(
        await (await api(base, OperationName.get, { id: record.id })).json(),
      ).result,
    };
  } finally {
    await closeBrowser(browser);
  }
}

export async function stageDashboardGuide(version: string) {
  await stageGuide("dashboard-catalog", [
    `Browser: ${version} on the current Linux host. The installed browser is not a pinned cross-host visual baseline.`,
    "The browser created, inspected, edited, and retired real PostgreSQL catalog records through the same server.",
    "MCP and API reads observed the same committed records. Wide and narrow views had no horizontal page overflow.",
    "The light and dark screenshots are current captures. They do not prove complete v2 dashboard coverage.",
    "Selected item cards show the current title and version. Record identifiers stay inside keyboard-accessible details until opened.",
  ]);
}

export async function dashboardPagingFixture(base: URL, prefix: string) {
  for (let index = 0; index < 22; index++) {
    await api(base, OperationName.create, {
      requestKey: crypto.randomUUID(),
      content: {
        kind: "skill",
        title: `${prefix} ${index}`,
        instructions: "Check the saved results.",
        dependencies: [],
      },
    });
  }
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const url = new URL("/dashboard?kind=skill", base);
    url.searchParams.set("search", prefix);
    await page.goto(url.href);
    const first = await page.locator("article.row").count();
    await page.getByRole("link", { name: "Next page", exact: true }).click();
    const second = await page.locator("article.row").count();
    const search = await page.getByLabel("Search titles", { exact: true }).inputValue();
    await page.getByLabel("Search titles", { exact: true }).fill("No matching browser fixture");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    return {
      first,
      second,
      search,
      empty: await page.locator("article.row").count(),
      body: await page.locator("main").textContent(),
    };
  } finally {
    await closeBrowser(browser);
  }
}

export async function dashboardEscapingFixture(base: URL, title: string) {
  const response = await api(base, OperationName.create, {
    requestKey: crypto.randomUUID(),
    content: { kind: "skill", title, instructions: title, dependencies: [] },
  });
  const record = CatalogResultSchema.parse(await response.json()).result;
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage();
    const document = await page.goto(new URL(`/dashboard?kind=skill&id=${record.id}`, base).href);
    return {
      status: document?.status(),
      content: await page.locator("main").textContent(),
      injected: await page.locator("main script,main img").count(),
      executed: await page.evaluate(() => Reflect.get(window, "__titan_xss")),
      csp: document?.headers()["content-security-policy"],
    };
  } finally {
    await closeBrowser(browser);
  }
}
