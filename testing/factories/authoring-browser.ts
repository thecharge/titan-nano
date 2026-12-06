import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium, type Locator, type Page } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function authoringBrowser(base: URL, kind: string, width: number) {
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
    await page.goto(new URL(`/dashboard?kind=${kind}`, base).href);
    const form = page.locator("form[data-authoring]").first();
    await form.getByLabel("Title", { exact: true }).fill(`Browser ${kind} ${width}`);
    if (kind === "script") {
      await form.getByLabel("Script language", { exact: true }).fill("python");
      await form.getByLabel("Script source", { exact: true }).fill("print('Browser source')");
    } else {
      await form
        .getByLabel("Template body", { exact: true })
        .fill("# Build\n\nState: {{status}} / {{count}} / {{ready}}");
      await form.getByRole("button", { name: "Add field", exact: true }).click();
      await form.getByLabel("Field name", { exact: true }).nth(1).fill("count");
      await form.getByLabel("Field type", { exact: true }).nth(1).selectOption("number");
      await form.getByRole("button", { name: "Add field", exact: true }).click();
      await form.getByLabel("Field name", { exact: true }).nth(2).fill("ready");
      await form.getByLabel("Field type", { exact: true }).nth(2).selectOption("boolean");
    }
    await submitAuthoring(page, form, "Create a draft");
    let text = await page
      .locator(`[aria-label="${kind === "script" ? "Script" : "Template"} preview"]`)
      .first()
      .textContent();
    let highlighted =
      kind === "script"
        ? await page.locator('[aria-label="Script preview"] .hljs-built_in').count()
        : 0;
    await page.getByText("Edit this draft", { exact: true }).click();
    const edit = page.locator('[aria-label="Selected item"] form[data-authoring]').first();
    await edit.getByLabel("Title", { exact: true }).fill(`Edited ${kind} ${width}`);
    await submitAuthoring(page, edit, "Save a new version");
    const version = (await page.locator('[aria-label="Selected item"]').textContent())?.includes(
      '"revision": 2',
    );
    if (kind === "template") {
      const render = page.locator('[aria-label="Render template"] form');
      await render
        .getByLabel("status", { exact: true })
        .fill("<script>window.__titan_xss=1</script>");
      await render.getByLabel("count", { exact: true }).fill("3");
      await render.getByLabel("ready", { exact: true }).selectOption("true");
      await render.getByRole("button", { name: "Render this version", exact: true }).click();
      await page.getByRole("heading", { name: "Rendered output", exact: true }).waitFor();
      text = await page.locator('[aria-label="Rendered output"]').textContent();
      highlighted = await page.locator('[aria-label="Rendered output"] script').count();
    }
    const violations = (
      await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
    ).violations.map((entry) => entry.id);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    const executed = await page.evaluate(() => Object.hasOwn(window, "__titan_xss"));
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page
      .locator(
        kind === "template" ? '[aria-label="Rendered output"]' : '[aria-label="Selected item"]',
      )
      .screenshot({
        path: join(
          workspaceRoot,
          `.titan-delivery/documentation-stage/authoring-${kind}-${width}.png`,
        ),
      });
    return { text, highlighted, version, violations, overflow, executed, errors, external };
  } finally {
    await closeBrowser(browser);
  }
}

async function submitAuthoring(page: Page, form: Locator, label: string): Promise<void> {
  if (!(await form.evaluate((element: HTMLFormElement) => element.checkValidity())))
    throw new Error("The authoring form has invalid fields.");
  const response = page.waitForResponse(
    (response) =>
      response.request().method() === "POST" &&
      new URL(response.url()).pathname.startsWith("/dashboard/catalog."),
    { timeout: 5000 },
  );
  await form.getByRole("button", { name: label, exact: true }).click();
  const saved = await response;
  if (saved.status() !== 303)
    throw new Error(`The authoring save returned HTTP ${saved.status()}.`);
  await page.waitForLoadState();
  await page.getByRole("heading", { name: "View and edit", exact: true }).waitFor();
}
