import { resolve } from "node:path";
import {
  HookCheckCommands,
  HookFile,
  HookTestCommand,
  QaChecks,
  QaCiCommands,
  QaTestCommand,
} from "@titan/constants";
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
  for (const command of QaCiCommands) availableCommands.add(JSON.stringify(command));
  const availableTests = new Set(files);
  const known = (file: string): boolean => availableTests.has(HookFile.RelativePrefix + file);
  const runnable = (command: readonly string[]): boolean =>
    availableCommands.has(JSON.stringify(command)) ||
    (QaTestCommand.every((part, index) => command[index] === part) &&
      command.length > QaTestCommand.length &&
      command.slice(QaTestCommand.length).every(known));
  return parsed.data.every(
    (row) =>
      row.commands.length > 0 &&
      row.commands.every(runnable) &&
      row.tests.every(known) &&
      row.fixtures.every(known),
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
