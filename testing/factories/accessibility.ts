import AxeBuilder from "@axe-core/playwright";
import { OperationName } from "@titan/constants";
import { type CatalogContent, CatalogResultSchema, PersonResultSchema } from "@titan/types";
import { chromium, type Page } from "playwright";
import { closeBrowser } from "./browser.ts";
import { newPerson } from "./people-input.ts";
import { api } from "./server-client.ts";

export const accessibilityCases = [
  { view: "access", theme: "light", width: 1440 },
  { view: "access", theme: "dark", width: 320 },
  { view: "skill", theme: "light", width: 1440 },
  { view: "skill", theme: "dark", width: 320 },
  { view: "workflow", theme: "light", width: 320 },
  { view: "persona", theme: "dark", width: 1440 },
  { view: "knowledge", theme: "light", width: 1440 },
  { view: "settings", theme: "dark", width: 320 },
  { view: "about", theme: "light", width: 320 },
  { view: "telemetry", theme: "dark", width: 1440 },
  { view: "docs", theme: "light", width: 320 },
  { view: "people", theme: "light", width: 1440 },
  { view: "people", theme: "dark", width: 320 },
];

export async function accessibilityAudit(
  base: URL,
  view: string,
  dark: boolean,
  width: number,
  ownerId: string,
) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const context = await browser.newContext({
      viewport: { width, height: 900 },
      colorScheme: dark ? "dark" : "light",
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const url = new URL("/dashboard", base);
    if (["skill", "workflow", "persona", "knowledge"].includes(view)) {
      const content = await accessibleContent(base, view, ownerId);
      const response = await api(base, OperationName.create, {
        requestKey: crypto.randomUUID(),
        content,
      });
      const record = CatalogResultSchema.parse(await response.json()).result;
      url.searchParams.set("kind", view);
      url.searchParams.set("id", record.id);
    } else {
      url.searchParams.set("view", view);
      if (view === "people") url.searchParams.set("id", await accessiblePerson(base));
    }
    await page.goto(url.href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    await page.locator("details").evaluateAll((nodes) => {
      for (const node of nodes) (node as HTMLDetailsElement).open = true;
    });
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    const keyboard = await keyboardChecks(page, view);
    const faults = await auditFaults(page);
    return {
      keyboard,
      faults,
      violations: result.violations.map((rule) => ({
        id: rule.id,
        impact: rule.impact,
        nodes: rule.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
      })),
      incomplete: result.incomplete.map((rule) => rule.id),
      reflow: await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      rules: result.passes.length,
    };
  } finally {
    await closeBrowser(browser);
  }
}

async function accessiblePerson(base: URL): Promise<string> {
  const response = await api(base, "people.update", newPerson("editor"));
  return PersonResultSchema.parse(await response.json()).result.identityId;
}

async function accessibleContent(
  base: URL,
  view: string,
  ownerId: string,
): Promise<CatalogContent> {
  if (view === "knowledge")
    return {
      kind: "knowledge",
      title: "Accessible knowledge",
      claim: "Read the saved result.",
      scope: "user",
      ownerId,
      projectId: null,
      sources: [],
      trust: "unassessed",
    };
  if (view === "persona")
    return {
      kind: "persona",
      title: "Accessible persona",
      objective: "Read the results.",
      skills: [],
    };
  if (view === "skill")
    return {
      kind: "skill",
      title: "Accessible skill",
      instructions: "# Read the result\n\nUse the **saved version**.",
      dependencies: [],
    };
  const skill = CatalogResultSchema.parse(
    await (
      await api(base, OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: "skill",
          title: "Accessible workflow input",
          instructions: "Read the results.",
          dependencies: [],
        },
      })
    ).json(),
  ).result;
  return {
    kind: "workflow",
    title: "Accessible workflow",
    steps: [
      { key: "read", skill: { id: skill.id, revision: skill.revision }, persona: null, after: [] },
      {
        key: "review",
        skill: { id: skill.id, revision: skill.revision },
        persona: null,
        after: ["read"],
      },
    ],
  };
}

async function keyboardChecks(page: Page, view: string) {
  await page.keyboard.press("Tab");
  const skip = await page.locator(".skip").evaluate((node) => node === document.activeElement);
  await page.keyboard.press("Enter");
  const main = await page.locator("main").evaluate((node) => node === document.activeElement);
  const menu = page.locator("[data-menu-toggle]");
  if ((await menu.getAttribute("aria-expanded")) === "false") await menu.click();
  await menu.focus();
  await page.keyboard.press("Enter");
  const closed = await page.locator("#workspace-menu").isHidden();
  await page.keyboard.press("Enter");
  await page.locator("#workspace-menu a").first().focus();
  await page.keyboard.press("Escape");
  const escaped = await menu.evaluate(
    (node) => node === document.activeElement && node.getAttribute("aria-expanded") === "false",
  );
  await page.keyboard.press("Enter");
  const pause = page.locator("[data-live-pause]");
  await pause.focus();
  await page.keyboard.press("Space");
  const paused = (await pause.getAttribute("aria-pressed")) === "true";
  await page.keyboard.press("Space");
  const resumed = (await pause.getAttribute("aria-pressed")) === "false";
  let rows = true;
  if (view === "workflow") {
    const form = page.locator('form[action="/dashboard/catalog.create"]');
    const add = form.locator("[data-add-row]");
    await add.focus();
    await page.keyboard.press("Enter");
    const input = form.locator("[data-array-row]").last().locator("input").first();
    const added = await input.evaluate((node) => node === document.activeElement);
    await form.locator("[data-remove-row]").last().focus();
    await page.keyboard.press("Enter");
    rows = added && (await add.evaluate((node) => node === document.activeElement));
  }
  await page.emulateMedia({ forcedColors: "active" });
  const visibleEditors = await page
    .locator(".json-editor textarea")
    .evaluateAll((nodes) =>
      nodes.every((node) => getComputedStyle(node).color !== "rgba(0, 0, 0, 0)"),
    );
  await page.emulateMedia({ forcedColors: "none" });
  return { skip, main, closed, escaped, paused, resumed, rows, visibleEditors };
}

async function auditFaults(page: Page) {
  await page.evaluate(() => {
    const button = document.createElement("button");
    button.style.cssText = "width:44px;height:44px";
    document.querySelector("main")?.append(button);
    const text = document.createElement("p");
    text.textContent = "This text has deliberately poor contrast.";
    text.style.cssText = "color:#eee;background:#fff";
    document.querySelector("main")?.append(text);
  });
  const result = await new AxeBuilder({ page })
    .withRules(["button-name", "color-contrast"])
    .analyze();
  return result.violations.map((rule) => rule.id).sort();
}
