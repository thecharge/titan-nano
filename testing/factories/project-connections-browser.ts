import type { Page } from "playwright";

export async function inspectProjectConnection(page: Page, projectId: string | null) {
  if (!projectId) throw new Error("Missing project ID.");
  const contextId = (await page.context().cookies()).find(
    (cookie) => cookie.name === "titan_context",
  )?.value;
  if (!contextId) throw new Error("Missing browser connection.");
  const panel = page.getByRole("region", { name: "Harness connections", exact: true });
  const row = panel
    .getByRole("listitem")
    .filter({ has: page.locator(`input[name="contextId"][value="${contextId}"]`) });
  await row.locator("summary").click();
  await row.getByLabel("Space", { exact: true }).selectOption("");
  await row.getByRole("button", { name: "Save connection space", exact: true }).click();
  await page
    .getByRole("complementary", { name: "Current space" })
    .getByText("Private space", { exact: true })
    .waitFor();
  await row.locator("summary").click();
  await row.getByLabel("Space", { exact: true }).selectOption(projectId);
  await row.getByRole("button", { name: "Save connection space", exact: true }).click();
  await page
    .getByRole("complementary", { name: "Current space" })
    .getByText("Checked review project", { exact: true })
    .waitFor();
  await row.locator("summary").click();
  await row.getByRole("button", { name: "Close connection", exact: true }).click();
  await page
    .getByRole("complementary", { name: "Current space" })
    .getByText("Private space", { exact: true })
    .waitFor();
  await row.locator("summary").click();
  await row.getByLabel("Space", { exact: true }).selectOption(projectId);
  await row.getByRole("button", { name: "Save connection space", exact: true }).click();
  await page
    .getByRole("complementary", { name: "Current space" })
    .getByText("Checked review project", { exact: true })
    .waitFor();
  await row.locator("summary").click();
  await row.getByRole("link", { name: "Read connection history", exact: true }).click();
  await page
    .getByRole("region", { name: "Connection history", exact: true })
    .getByText("Version 4: Private space - Closed", { exact: true })
    .waitFor();
  return true;
}
