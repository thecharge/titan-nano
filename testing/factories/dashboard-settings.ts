import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function settingsBrowser(base: URL, narrow: boolean) {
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
    await page.goto(new URL("/dashboard?view=settings", base).href);
    const region = page.getByRole("region", { name: "Settings and integrations" });
    const field = region.getByLabel("Items per dashboard page", { exact: true });
    const initial = Number(await field.inputValue());
    const requestLimit = region.getByLabel("Requests per person in each window", { exact: true });
    const requestWindow = region.getByLabel("Request window (milliseconds)", { exact: true });
    const initialRequestLimit = Number(await requestLimit.inputValue());
    const initialRequestWindow = Number(await requestWindow.inputValue());
    const desiredRequestLimit = initialRequestLimit === 10000 ? 10001 : 10000;
    const desiredRequestWindow = initialRequestWindow === 60000 ? 59000 : 60000;
    await requestLimit.fill(String(desiredRequestLimit));
    await requestWindow.fill(String(desiredRequestWindow));
    const feature = region.getByLabel("Catalog changes", { exact: true });
    const initialFeature = await feature.inputValue();
    const desiredFeature = initialFeature === "true" ? "false" : "true";
    await feature.selectOption(desiredFeature);
    const desired = initial === 5 ? 6 : 5;
    await field.fill(String(desired));
    await region.getByRole("button", { name: "Preview changes" }).click();
    await page.waitForURL(/settings\.preview$/);
    const preview = await region.textContent();
    const before = await (
      await page.request.post(new URL("/api/settings.read", base).href, { data: {} })
    ).json();
    await region.getByRole("button", { name: "Save settings" }).click();
    await page.waitForURL(/view=settings$/);
    const after = await (
      await page.request.post(new URL("/api/settings.read", base).href, { data: {} })
    ).json();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    const text = await region.textContent();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page.screenshot({
      path: join(
        workspaceRoot,
        `.titan-delivery/documentation-stage/dashboard-settings${narrow ? "-mobile" : ""}.png`,
      ),
      fullPage: true,
    });
    await region.getByLabel("Find a setting").fill("interval");
    await region.getByRole("button", { name: "Search", exact: true }).click();
    const visibleFields = await region.locator('input[type="number"]').count();
    await region.getByLabel("Catalog changes", { exact: true }).selectOption(initialFeature);
    await region.getByRole("button", { name: "Save settings" }).click();
    await page.waitForURL(/view=settings$/);
    return {
      initial,
      initialRequestLimit,
      initialRequestWindow,
      desiredRequestLimit,
      desiredRequestWindow,
      desired,
      initialFeature,
      desiredFeature,
      preview,
      before,
      after,
      text,
      errors,
      overflow,
      visibleFields,
    };
  } finally {
    await closeBrowser(browser);
  }
}

export async function rejectedSettingsForm(base: URL, mode: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage();
    await page.goto(new URL("/dashboard?view=settings", base).href);
    const state = await (
      await page.request.post(new URL("/api/settings.read", base).href, { data: {} })
    ).json();
    const form = {
      expectedRevision: String(state.result.revision),
      requestKey: crypto.randomUUID(),
      dashboardPageSize: "8",
      eventPollMs: String(state.result.values.eventPollMs),
      eventMaxStreams: String(state.result.values.eventMaxStreams),
    };
    if (mode === "stale")
      await page.request.post(new URL("/api/settings.update", base).href, {
        data: {
          expectedRevision: state.result.revision,
          requestKey: crypto.randomUUID(),
          values: { ...state.result.values, dashboardPageSize: 10 },
        },
      });
    const response = await page.request.post(new URL("/dashboard/settings.update", base).href, {
      form,
      headers: { origin: mode === "foreign" ? "https://foreign.invalid" : base.origin },
    });
    return { status: response.status(), text: await response.text() };
  } finally {
    await closeBrowser(browser);
  }
}
