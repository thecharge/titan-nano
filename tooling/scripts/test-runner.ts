import { resolve } from "node:path";
import { DeliverySettings, HookFile } from "@titan/constants";
import { DeliveryMessages } from "@titan/messages";
import type { HookRunner } from "@titan/types";
import { commandStatus } from "./hook-process.ts";
import { selectOfflineTests } from "./offline-selection.ts";

export async function runTests(
  root: string,
  selected: unknown,
  run: HookRunner = commandStatus,
): Promise<number> {
  const files = await selectOfflineTests(root, selected);
  console.log(DeliveryMessages.local);
  const tests = await run(
    [process.execPath, DeliverySettings.test, ...DeliverySettings.arguments, ...files],
    root,
  );
  const coverage = await run([process.execPath, ...DeliverySettings.coverage], root);
  if (tests || coverage) return tests || coverage;
  return run([process.execPath, ...DeliverySettings.documentation], root);
}

if (import.meta.main)
  process.exitCode = await runTests(
    resolve(import.meta.dir, HookFile.RepositoryRoot),
    process.argv.slice(2),
  );
