import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function componentBrowser(base: URL, type: string, width: number) {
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
    await page.goto(new URL("/dashboard?kind=component", base).href);
    const form = page.locator("form[data-authoring]").first();
    await form.getByLabel("Title", { exact: true }).fill(`Browser ${type} ${width}`);
    await form.getByLabel("Component type", { exact: true }).selectOption(type);
    if (type === "api" || type === "mcp-http")
      await form.getByLabel("Server URL", { exact: true }).fill("https://example.invalid/mcp");
    if (type === "mcp-stdio") {
      await form.getByLabel("Program", { exact: true }).fill("not-installed-mcp");
      await form.getByLabel("Arguments, one per line", { exact: true }).fill("--fixture");
    }
    if (type === "script") {
      await form.getByLabel("Script language", { exact: true }).fill("not-installed-language");
      await form.getByLabel("Script source", { exact: true }).fill("print('fixture')");
    }
    await form.getByLabel("Time limit in milliseconds", { exact: true }).fill("12345");
    await form.getByRole("button", { name: "Add route", exact: true }).click();
    await form.getByLabel("Route name", { exact: true }).fill("inspect");
    await form.getByLabel("Target operation", { exact: true }).fill("inspect");
    await form.getByLabel("Route description", { exact: true }).fill("Read the fixture.");
    await form.getByRole("button", { name: "Add setting", exact: true }).click();
    await form.getByLabel("Setting name", { exact: true }).fill("region");
    await form.getByLabel("Public value", { exact: true }).fill("test");
    const programVisible = await form.getByLabel("Program", { exact: true }).isVisible();
    const sourceVisible = await form.getByLabel("Script source", { exact: true }).isVisible();
    const input = JSON.parse(await form.locator("textarea[name=payload]").inputValue());
    await form.getByRole("button", { name: "Create a draft", exact: true }).click();
    await page.getByRole("heading", { name: "View and edit", exact: true }).waitFor();
    await page.getByText("Edit this draft", { exact: true }).click();
    const saved = await page.getByLabel("Component preview", { exact: true }).first().textContent();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    const violations = (
      await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze()
    ).violations.map((entry) => entry.id);
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page.locator('[aria-label="Selected item"] [data-component-source]').screenshot({
      path: join(
        workspaceRoot,
        `.titan-delivery/documentation-stage/component-${type}-${width}.png`,
      ),
    });
    return {
      programVisible,
      sourceVisible,
      kind: input.content.connection.type,
      timeoutMs: input.content.connection.timeoutMs,
      routes: input.content.routes.length,
      settings: input.content.settings.length,
      saved: saved?.includes("Draft configuration") ?? false,
      errors,
      external,
      overflow,
      violations,
    };
  } finally {
    await closeBrowser(browser);
  }
}
