import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { OperationName } from "@titan/constants";
import { CatalogResultSchema } from "@titan/types";
import { chromium, type Locator } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";
import { api } from "./server-client.ts";

export async function richDashboardJourney(base: URL, kind: string) {
  await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL(`/dashboard?kind=${kind}`, base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const form = page.locator("form[data-authoring]").last();
    await form.getByLabel("Title", { exact: true }).fill(`Documented ${kind}`);
    if (kind === "workflow") await authorWorkflow(base, form);
    else
      await form
        .getByLabel(kind === "skill" ? "Instructions" : kind === "persona" ? "Goal" : "Note", {
          exact: true,
        })
        .fill(
          "# Review the test results\n\nRead the **latest version** before changing an item.\n\n```typescript\nconst version = 1;\n```\n\n<Note>Use the saved version.</Note>",
        );
    await form.getByText("Advanced JSON", { exact: true }).click();
    await page.waitForFunction(
      (element) =>
        element?.querySelector(".json-preview code")?.textContent ===
        element?.querySelector<HTMLTextAreaElement>('textarea[name="payload"]')?.value,
      await form.elementHandle(),
    );
    const jsonHighlight = await form.locator(".json-preview .hljs-attr").count();
    const jsonText = await form.locator(".json-preview code").textContent();
    const jsonInput = await form.locator('textarea[name="payload"]').inputValue();
    if (kind === "skill")
      await form.locator(".json-editor").screenshot({
        path: join(workspaceRoot, ".titan-delivery/documentation-stage/dashboard-json.png"),
      });
    await form.getByText("Advanced JSON", { exact: true }).click();
    await page.screenshot({
      path: join(workspaceRoot, ".titan-delivery/documentation-stage/dashboard-authoring.png"),
      fullPage: true,
    });
    await form.getByRole("button", { name: "Create a draft", exact: true }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const id = new URL(page.url()).searchParams.get("id");
    const record = CatalogResultSchema.parse(
      await (await api(base, OperationName.get, { id })).json(),
    ).result;
    const panel = page.getByRole("region", { name: "Selected item", exact: true });
    const diagram = await panel.locator(":scope > .article .mermaid svg").count();
    const bold = await panel.locator(".article strong").count();
    const notes = await panel.getByRole("note").count();
    const highlighted = await panel.locator(".hljs-keyword").count();
    await panel.screenshot({
      path: join(workspaceRoot, `.titan-delivery/documentation-stage/dashboard-${kind}.png`),
    });
    if (kind === "skill")
      await page.screenshot({
        path: join(workspaceRoot, ".titan-delivery/documentation-stage/dashboard-light.png"),
        fullPage: true,
      });
    const text = await panel.textContent();
    await panel.getByText("Edit this draft", { exact: true }).click();
    const updateForm = panel.locator("form[data-authoring]").first();
    await updateForm.getByLabel("Title", { exact: true }).fill(`Documented ${kind} edited`);
    await updateForm.getByRole("button", { name: "Save a new version", exact: true }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const updated = CatalogResultSchema.parse(
      await (await api(base, OperationName.get, { id })).json(),
    ).result;
    await page.locator("summary").filter({ hasText: "Archive this item" }).click();
    await page.getByRole("button", { name: "Archive this item", exact: true }).click();
    const retired = CatalogResultSchema.parse(
      await (await api(base, OperationName.get, { id, revision: 3 })).json(),
    ).result;
    return {
      record,
      jsonHighlight,
      jsonText,
      jsonInput,
      updated,
      retired,
      diagram,
      bold,
      highlighted,
      notes,
      text,
      errors,
      version: browser.version(),
    };
  } finally {
    await closeBrowser(browser);
  }
}
async function authorWorkflow(base: URL, form: Locator) {
  const response = await api(base, OperationName.create, {
    requestKey: crypto.randomUUID(),
    content: {
      kind: "skill",
      title: "Pinned review skill",
      instructions: "Read the latest test results.",
      dependencies: [],
    },
  });
  const skill = CatalogResultSchema.parse(await response.json()).result;
  for (const key of ["inspect", "review"]) {
    await form.getByRole("button", { name: "Add step", exact: true }).click();
    const row = form.locator("[data-array-row]").last();
    await row.getByLabel("Step name", { exact: true }).fill(key);
    await row.getByLabel("Skill ID", { exact: true }).fill(skill.id);
    if (key === "review")
      await row
        .getByLabel("Run after (step names, comma separated)", { exact: true })
        .fill("inspect");
  }
}
export async function documentationBrowser(base: URL, narrow: boolean, guide?: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: narrow ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
      colorScheme: narrow ? "dark" : "light",
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(5000);
    await page.goto(new URL("/dashboard", base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    if (narrow) await page.getByRole("button", { name: "Menu", exact: true }).click();
    await page.getByRole("link", { name: "Documentation", exact: true }).click({ timeout: 5000 });
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    if (guide) {
      await page.getByRole("link", { name: guide, exact: true }).click();
      await page.waitForSelector('html[data-dashboard-ready="true"]');
    }
    page.setDefaultTimeout(5000);
    const article = page.getByRole("region", { name: "Documentation", exact: true });
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll(".article img")).every(
        (image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
      ),
    );
    const images = await page
      .locator(".article img")
      .evaluateAll((elements) =>
        elements.map(
          (image) => image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0,
        ),
      );
    const width = await page.evaluate(() => ({
      actual: document.documentElement.scrollWidth,
      viewport: innerWidth,
    }));
    if (!guide)
      await page.screenshot({
        path: join(
          workspaceRoot,
          `.titan-delivery/documentation-stage/${narrow ? "dashboard-docs-mobile.png" : "dashboard-docs.png"}`,
        ),
        fullPage: true,
        timeout: 5000,
        animations: "disabled",
      });
    return {
      body: await article.textContent(),
      diagrams: await article.locator(".mermaid svg").count(),
      code: await article.locator("pre .hljs-keyword, pre .hljs-attr").count(),
      images,
      width,
      errors,
    };
  } finally {
    await closeBrowser(browser);
  }
}
export async function invalidWorkflowBrowser(base: URL, mode: string) {
  const skill = CatalogResultSchema.parse(
    await (
      await api(base, OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: "skill",
          title: "Invalid workflow dependency",
          instructions: "Check the saved results.",
          dependencies: [],
        },
      })
    ).json(),
  ).result;
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage();
    await page.goto(new URL("/dashboard?kind=workflow", base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const form = page.locator("form[data-authoring]").last();
    const title = `Refused workflow ${crypto.randomUUID()}`;
    await form.getByLabel("Title", { exact: true }).fill(title);
    await form.getByRole("button", { name: "Add step", exact: true }).click();
    await form.getByLabel("Step name", { exact: true }).fill("inspect");
    await form
      .getByLabel("Skill ID", { exact: true })
      .fill(mode === "missing" ? crypto.randomUUID() : skill.id);
    if (mode === "cycle")
      await form
        .getByLabel("Run after (step names, comma separated)", { exact: true })
        .fill("inspect");
    const response = page.waitForResponse((response) =>
      response.url().endsWith("/dashboard/catalog.create"),
    );
    await form.getByRole("button", { name: "Create a draft", exact: true }).click();
    const result = await (
      await api(base, OperationName.list, { kind: "workflow", search: title })
    ).json();
    return {
      status: (await response).status(),
      alert: await page.getByRole("alert").textContent(),
      records: result.result,
    };
  } finally {
    await closeBrowser(browser);
  }
}
