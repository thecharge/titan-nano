import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";

export async function accountBrowser(base: URL, width: number, policy: string, token: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const page = await browser.newPage({
      viewport: { width, height: 1000 },
      reducedMotion: "reduce",
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/dashboard?view=access", base).href);
    const settings = JSON.parse(policy);
    await page.getByLabel("Sign-in mode", { exact: true }).selectOption("jwt");
    await page.getByLabel("Sign-in server URL", { exact: true }).fill(settings.issuer);
    await page.getByLabel("Token audience", { exact: true }).fill(settings.audience);
    await page
      .getByLabel("Maximum token age (seconds)", { exact: true })
      .fill(String(settings.maximumAgeSeconds));
    await page
      .getByLabel("Public signing keys (JSON)", { exact: true })
      .fill(JSON.stringify(settings.keys));
    await page.getByLabel("Owner account token", { exact: true }).fill(token);
    await page.getByRole("button", { name: "Save sign-in rules" }).click();
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    await page.getByText("Saved sign-in version 1", { exact: true }).waitFor();
    const cookies = await page.context().cookies();
    const privateCookie = cookies.some(
      (cookie) => cookie.name === "titan_access" && cookie.httpOnly && cookie.sameSite === "Strict",
    );
    const tokenExposed = await page
      .locator("body")
      .textContent()
      .then((text) => text?.includes(token));
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page.screenshot({
      path: join(
        workspaceRoot,
        `.titan-delivery/documentation-stage/dashboard-access-${width}.png`,
      ),
      fullPage: true,
    });
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.waitForURL(/\/login$/);
    await page.getByLabel("Account token", { exact: true }).fill("wrong-token");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByRole("alert").waitFor();
    const invalidRefused = await page.getByRole("alert").textContent();
    await page.getByLabel("Account token", { exact: true }).fill(token);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForURL(/\/dashboard$/);
    await page.goto(new URL("/dashboard?view=access", base).href);
    await page.getByLabel("Sign-in mode", { exact: true }).selectOption("local");
    await page.getByRole("button", { name: "Save sign-in rules" }).click();
    await page.getByText("Saved sign-in version 2", { exact: true }).waitFor();
    return {
      errors,
      overflow,
      privateCookie,
      tokenExposed,
      invalidRefused,
      local: await page.getByLabel("Sign-in mode", { exact: true }).inputValue(),
    };
  } finally {
    await closeBrowser(browser);
  }
}
