import type { Browser } from "playwright";

export async function closeBrowser(browser: Browser): Promise<void> {
  for (const context of browser.contexts()) await context.close();
  await browser.close();
}
