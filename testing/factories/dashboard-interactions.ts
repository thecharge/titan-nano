import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { OperationName } from "@titan/constants";
import { CatalogResultSchema } from "@titan/types";
import { chromium, type Locator, type Page } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";
import { api } from "./server-client.ts";

export async function authoringInteraction(base: URL, mode: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    await page.goto(
      new URL(`/dashboard?kind=${mode === "workflow" ? "workflow" : "skill"}`, base).href,
    );
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const toggle = page.getByRole("button", { name: "Menu", exact: true });
    const initiallyCollapsed = (await toggle.getAttribute("aria-expanded")) === "false";
    if (initiallyCollapsed) await toggle.click();
    await toggle.focus();
    await toggle.press("Enter");
    const closed = await page
      .getByRole("navigation", { name: "Workspace", includeHidden: true })
      .isHidden();
    await toggle.click();
    const opened = await toggle.getAttribute("aria-expanded");
    const form = page.locator("form[data-authoring]").last();
    const preview = form.locator("[data-content-preview]");
    if (mode === "workflow") {
      await form.getByRole("button", { name: "Add step", exact: true }).click();
      await form.getByLabel("Step name", { exact: true }).fill("inspect");
      await preview.locator(".mermaid svg").waitFor();
      await form.getByLabel("Step name", { exact: true }).fill("review");
      await page.waitForFunction(() =>
        document.querySelector("[data-content-preview] svg")?.textContent?.includes("review"),
      );
    } else {
      await editProsePreview(page, form, preview, mode);
    }
    const rendered = await preview.innerHTML();
    const source = await form.locator('textarea[name="payload"]').inputValue();
    let removed = false;
    if (mode === "workflow") {
      await form.getByRole("button", { name: "Remove step", exact: true }).click();
      await page.waitForFunction(() =>
        document.querySelector("[data-content-preview]")?.textContent?.includes("No steps yet"),
      );
      removed = (await preview.locator("svg").count()) === 0;
    }
    const result = {
      initiallyCollapsed,
      removed,
      closed,
      opened,
      preview: rendered,
      source,
      links: await preview.locator('a[href^="javascript:"]').count(),
      scripts: await preview.locator("script").count(),
      width: await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    };
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    if (mode === "skill")
      await form.screenshot({
        path: join(workspaceRoot, ".titan-delivery/documentation-stage/dashboard-editor.png"),
      });
    return result;
  } finally {
    await closeBrowser(browser);
  }
}

export async function pickerInteraction(base: URL, mode: string) {
  const kind = mode === "persona" ? "persona" : "skill";
  const prefix = `Picker ${crypto.randomUUID()}`;
  for (let index = 0; index < 6; index++)
    await api(base, OperationName.create, {
      requestKey: crypto.randomUUID(),
      content:
        kind === "skill"
          ? {
              kind,
              title: `${prefix} ${index}`,
              instructions: "Read the results.",
              dependencies: [],
            }
          : { kind, title: `${prefix} ${index}`, objective: "Review the results.", skills: [] },
    });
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
    await form.getByRole("button", { name: "Add step", exact: true }).click();
    const picker = form.locator(`[data-picker][data-kind="${kind}"]`);
    await picker.locator("summary").click();
    if (mode === "denied")
      await page.route("**/api/catalog.list", (route) =>
        route.fulfill({ status: 403, contentType: "application/json", body: '{"error":"DENIED"}' }),
      );
    await picker
      .getByLabel("Filter saved items")
      .fill(mode === "empty" ? crypto.randomUUID() : prefix);
    await picker.getByRole("button", { name: "Find items" }).click();
    await page.waitForFunction(() =>
      Boolean(
        document
          .querySelector("[data-picker][open] [data-picker-status]")
          ?.textContent?.match(/Choose|No matching|could not be loaded/),
      ),
    );
    const first = await picker.locator("[data-picker-choice]").count();
    let second = 0;
    let selectedId = "";
    if (mode === "skill" || mode === "persona") {
      await picker.getByRole("button", { name: "Next items" }).click();
      await page.waitForFunction(
        () => document.querySelectorAll("[data-picker][open] [data-picker-choice]").length === 1,
      );
      second = await picker.locator("[data-picker-choice]").count();
      selectedId =
        (await picker.locator("[data-picker-choice]").getAttribute("data-picker-choice")) ?? "";
      await picker.locator("[data-picker-choice]").click();
    }
    const content = JSON.parse(await form.locator('textarea[name="payload"]').inputValue()).content;
    return {
      selectedId,
      pinnedId: content.steps[0][kind]?.id ?? "",
      first,
      second,
      status: await picker.locator("[data-picker-status]").textContent(),
      content: JSON.parse(await form.locator('textarea[name="payload"]').inputValue()).content,
      nextDisabled: await picker.getByRole("button", { name: "Next items" }).isDisabled(),
    };
  } finally {
    await closeBrowser(browser);
  }
}

export async function liveInteraction(base: URL, mode: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage();
    let requests = 0;
    const cursors: string[] = [];
    await page.route("**/api/events.read", async (route) => {
      requests++;
      cursors.push(JSON.parse(route.request().postData() ?? "{}").after);
      if (mode === "denied") return route.fulfill({ status: 403 });
      if (mode === "malformed" && requests === 1)
        return route.fulfill({
          contentType: "text/event-stream",
          body: 'event: catalog\ndata: {"sequence":"bad"}\n\n',
        });
      if (mode === "reconnect" && requests === 1)
        return route.fulfill({
          contentType: "text/event-stream",
          body: 'id: 1\nevent: catalog\ndata: {"sequence":"1","workspaceId":"10000000-0000-4000-8000-000000000001","authorId":"10000000-0000-4000-8000-000000000002","action":"catalog.create","entryId":"10000000-0000-4000-8000-000000000003","revision":1}\n\n',
        });
      return route.continue();
    });
    await page.goto(new URL("/dashboard", base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const status = page.locator("[data-live-status]");
    if (mode === "denied")
      await page.waitForFunction(() =>
        document.querySelector("[data-live-status]")?.textContent?.includes("Check your access"),
      );
    else {
      const created = CatalogResultSchema.parse(
        await (
          await api(base, OperationName.create, {
            requestKey: crypto.randomUUID(),
            content: {
              kind: "skill",
              title: `Stream ${crypto.randomUUID()}`,
              instructions: "Read the results.",
              dependencies: [],
            },
          })
        ).json(),
      ).result;
      await page.waitForFunction(
        (id) => document.querySelector<HTMLElement>("[data-live-status]")?.dataset.entryId === id,
        created.id,
      );
    }
    return {
      requests,
      cursors,
      status: await status.textContent(),
      cursor: await status.getAttribute("data-cursor"),
      time: await page.locator("[data-live-time]").getAttribute("datetime"),
    };
  } finally {
    await closeBrowser(browser);
  }
}

async function editProsePreview(
  page: Page,
  form: Locator,
  preview: Locator,
  mode: string,
): Promise<void> {
  const field = form.getByLabel("Instructions", { exact: true });
  await field.fill(
    mode === "unsafe"
      ? "<script>window.injected=true</script>[bad](javascript:alert(1))"
      : "Read the result",
  );
  if (mode === "skill") {
    await field.selectText();
    await form.getByRole("button", { name: "Bold", exact: true }).click();
    await preview.locator("strong").waitFor();
  }
  if (mode === "unsafe")
    await page.waitForFunction(() =>
      document.querySelector("[data-content-preview]")?.textContent?.includes("window.injected"),
    );
  if (mode === "invalid") {
    await form.getByText("Advanced JSON", { exact: true }).click();
    await form.locator('textarea[name="payload"]').fill("{broken");
    await page.waitForFunction(() =>
      document.querySelector("[data-content-preview]")?.textContent?.includes("Fix the fields"),
    );
  }
}
