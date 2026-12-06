import { stageGuide } from "./documentation.ts";

export async function stageDashboardGuide(version: string) {
  await stageGuide("dashboard-catalog", [
    `Browser: ${version} on the current Linux host. The installed browser is not a pinned cross-host visual baseline.`,
    "The browser created, inspected, edited, and retired real PostgreSQL catalog records through the same server.",
    "MCP and API reads observed the same committed records. Wide and narrow views had no horizontal page overflow.",
    "The light and dark screenshots are current captures. They do not prove complete v2 dashboard coverage.",
    "Selected item cards show the current title and version. Record identifiers stay inside keyboard-accessible details until opened.",
  ]);
}
