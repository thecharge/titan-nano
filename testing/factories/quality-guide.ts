import { HookCheckCommands, QaChecks } from "@titan/constants";
import { checkQa } from "../../tooling/scripts/check-qa.ts";
import { commandStatus } from "../../tooling/scripts/hook-process.ts";
import { stageGuide } from "./documentation.ts";
import { workspaceRoot } from "./paths.ts";

export const qualityCommandCases = ["check:structure", "check:quality", "check:qa"];

export async function qualityCommand(name: string): Promise<number> {
  return commandStatus([process.execPath, "run", name], workspaceRoot);
}

export async function stageQualityGuide(): Promise<void> {
  if ((await checkQa(workspaceRoot)) !== 0) throw new Error("The quality plan failed.");
  await stageGuide("quality-checks", [
    "The public structure, quality, and QA inventory commands passed.",
    "This producer checks the plan and public commands. It does not run every listed scenario.",
    "",
    "| Layer | Tests | Limits |",
    "| --- | --- | --- |",
    ...QaChecks.map(
      (row) =>
        `| ${row.id} | ${row.tests.map((file) => `\`${file}\``).join(", ")} | ${row.limits} |`,
    ),
    "",
    `The full hook plan contains ${HookCheckCommands.length} commands.`,
  ]);
}
