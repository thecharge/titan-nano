import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { chromium } from "playwright";
import { closeBrowser } from "./browser.ts";
import { workspaceRoot } from "./paths.ts";
import { inspectProjectConnection } from "./project-connections-browser.ts";

export async function projectsBrowser(base: URL, narrow: boolean, memberId: string) {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    args: ["--no-sandbox"],
    headless: true,
  });
  try {
    const context = await browser.newContext({
      viewport: { width: narrow ? 390 : 1440, height: 1000 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(new URL("/dashboard?view=projects", base).href);
    const create = page.getByRole("region", { name: "Create project", exact: true });
    await create.getByLabel("Name", { exact: true }).fill("Shared review project");
    await create
      .getByLabel("Description", { exact: true })
      .fill("Check project authoring and private defaults.");
    await create.getByRole("button", { name: "Create project", exact: true }).click();
    await page.waitForURL(/view=projects&id=/);
    const projectId = new URL(page.url()).searchParams.get("id");
    const editor = page.getByRole("region", { name: "Project editor", exact: true });
    await editor.getByLabel("Name", { exact: true }).fill("Checked review project");
    const member = editor.getByRole("group", { name: "Add a member", exact: true });
    await member.getByLabel("Member ID", { exact: true }).fill(memberId);
    await member.getByLabel("Project role", { exact: true }).selectOption("editor");
    await editor.getByRole("button", { name: "Save project", exact: true }).click();
    await page.getByText("Saved project version 2", { exact: true }).waitFor();
    const namedMember = await page
      .getByRole("group", { name: "Named project reviewer", exact: true })
      .count();
    const memberList = await page
      .getByRole("region", { name: "Current project members", exact: true })
      .textContent();
    await page.getByRole("button", { name: "Use this project", exact: true }).click();
    await page.waitForURL(/view=projects$/);
    const selected = await page.getByRole("complementary", { name: "Current space" }).textContent();
    const connectionsChecked = await inspectProjectConnection(page, projectId);
    const accessibility = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
      .analyze();
    await mkdir(join(workspaceRoot, ".titan-delivery/documentation-stage"), { recursive: true });
    await page.screenshot({
      path: join(
        workspaceRoot,
        `.titan-delivery/documentation-stage/dashboard-projects${narrow ? "-mobile" : ""}.png`,
      ),
      fullPage: true,
    });
    await page.goto(new URL("/dashboard?kind=skill", base).href);
    await page.waitForSelector('html[data-dashboard-ready="true"]');
    await page.getByLabel("Title", { exact: true }).fill("Project skill from the dashboard");
    await page.getByRole("button", { name: "Create a draft", exact: true }).click();
    await page.waitForURL(/kind=skill&id=/);
    const itemId = new URL(page.url()).searchParams.get("id");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    const contextId = (await page.context().cookies()).find(
      (cookie) => cookie.name === "titan_context",
    )?.value;
    await page.goto(new URL("/dashboard?view=projects", base).href);
    await page.getByRole("button", { name: "Use private space", exact: true }).click();
    await page.goto(new URL(`/dashboard?kind=skill&id=${itemId}`, base).href);
    const hidden = await page.getByRole("alert").textContent();
    return {
      projectId,
      namedMember,
      memberList,
      itemId,
      contextId,
      selected,
      connectionsChecked,
      overflow,
      errors,
      hidden,
      violations: accessibility.violations.map((violation) => violation.id),
    };
  } finally {
    await closeBrowser(browser);
  }
}
