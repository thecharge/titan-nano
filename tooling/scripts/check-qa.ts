import { resolve } from "node:path";
import { HookCheckCommands, HookFile, HookTestCommand, QaChecks } from "@titan/constants";
import { QualityMessages } from "@titan/messages";
import { QaPlanSchema } from "@titan/types";
import { selectOfflineTests } from "./offline-selection.ts";

export function validQaPlan(
  input: unknown,
  commands: readonly (readonly string[])[],
  files: readonly string[],
): boolean {
  const parsed = QaPlanSchema.safeParse(input);
  if (!parsed.success) return false;
  const availableCommands = new Set(commands.map((command) => JSON.stringify(command)));
  if (!availableCommands.has(JSON.stringify(HookTestCommand))) return false;
  const availableTests = new Set(files);
  return parsed.data.every(
    (row) =>
      row.commands.every((command) => availableCommands.has(JSON.stringify(command))) &&
      row.tests.every((file) => availableTests.has(HookFile.RelativePrefix + file)),
  );
}

export async function checkQa(
  root = resolve(import.meta.dir, HookFile.RepositoryRoot),
): Promise<number> {
  const valid = validQaPlan(QaChecks, HookCheckCommands, await selectOfflineTests(root, []));
  if (!valid) console.error(QualityMessages.qa);
  return valid ? 0 : 1;
}

if (import.meta.main) process.exitCode = await checkQa();
