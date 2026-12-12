import {
  HookCheckCommands,
  HookCheckScope,
  HookDocumentationCheckCommands,
  HookFailureMark,
  HookFormalCommand,
  HookMutationCommand,
  HookParallelism,
  HookTestCommand,
  ShardSettings,
  TextSymbol,
} from "@titan/constants";
import { HookMessage, hookCheckResult } from "@titan/messages";
import { mapCapped } from "@titan/streams";
import {
  type HookChange,
  HookChangesSchema,
  type HookReporter,
  type HookRunner,
} from "@titan/types";
import { checkHookPolicy } from "./hook-policy.ts";
import { verificationCommandStatus } from "./hook-process.ts";
import { hookScope } from "./hook-scope.ts";
import { scanSnapshotFiles } from "./hook-secrets.ts";
import { readWorkspaces } from "./workspaces.ts";

export async function checkHookSnapshot(
  directory: string,
  files: readonly string[],
  run: HookRunner = verificationCommandStatus,
  report: HookReporter = console.log,
  changes: readonly HookChange[] | null = null,
  staticOnly = false,
): Promise<number> {
  await checkHookPolicy(directory);
  const exitCode = await scanSnapshotFiles(directory, files);
  if (exitCode !== 0) return exitCode;
  const scope = staticOnly ? HookCheckScope.Documentation : await snapshotScope(directory, changes);
  const pushMessage =
    scope === HookCheckScope.Documentation ? HookMessage.DocumentationScope : HookMessage.FullScope;
  report(staticOnly ? HookMessage.CommitScope : pushMessage);
  const commands =
    scope === HookCheckScope.Documentation ? HookDocumentationCheckCommands : HookCheckCommands;
  const statics = commands.filter(
    (command) =>
      command !== HookTestCommand &&
      command !== HookMutationCommand &&
      !(staticOnly && command === HookFormalCommand),
  );
  const results = await mapCapped(statics, HookParallelism.checks, async (command) => {
    const started = performance.now();
    const code = await run(command, directory);
    return (
      hookCheckResult(command, code, performance.now() - started) +
      (code ? HookFailureMark : TextSymbol.Empty)
    );
  });
  for (const line of results) report(line);
  if (results.some((line) => line.endsWith(HookFailureMark))) return 1;
  for (const command of [HookTestCommand, HookMutationCommand]) {
    if (!commands.includes(command)) continue;
    if (command === HookTestCommand)
      process.env[ShardSettings.environment] ??= HookParallelism.testShards;
    const started = performance.now();
    const code = await run(command, directory);
    report(hookCheckResult(command, code, performance.now() - started));
    if (code !== 0) return 1;
  }
  return exitCode;
}

export async function snapshotScope(directory: string, changes: readonly HookChange[] | null) {
  const parsed = HookChangesSchema.safeParse(changes);
  return parsed.success && parsed.data.length
    ? hookScope(
        parsed.data,
        (await readWorkspaces(directory)).map((owner) => owner.directory),
      )
    : HookCheckScope.Full;
}
