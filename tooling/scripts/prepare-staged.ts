import { lstat } from "node:fs/promises";
import { resolve } from "node:path";
import {
  GitHookFormat,
  HookFile,
  HookLimit,
  HookPreparation,
  ReadmeHydration,
  TextSymbol,
} from "@titan/constants";
import { HookMessage } from "@titan/messages";
import type { HookRunner } from "@titan/types";
import { commandOutput, commandStatus } from "./hook-process.ts";
import { hydrateReadmes } from "./hydrate-readmes.ts";

export async function prepareStaged(
  root: string,
  mode: string,
  run: HookRunner = commandStatus,
  inventory = () => commandOutput(HookPreparation.inventory, { cwd: root, raw: true }),
): Promise<number> {
  if (mode === HookPreparation.modes[2]) {
    const code = await hydrateReadmes(root, run);
    return code || run([...HookPreparation.stage, ...ReadmeHydration.outputs], root);
  }
  if (mode !== HookPreparation.modes[0] && mode !== HookPreparation.modes[1])
    throw new Error(HookMessage.Preparation);
  const pattern =
    mode === HookPreparation.modes[0] ? HookPreparation.code : HookPreparation.documents;
  const files = (await inventory())
    .split(GitHookFormat.Null)
    .filter((file) => file && pattern.test(file));
  if (files.length > HookLimit.ChangedFiles) throw new Error(HookMessage.OutputLimit);
  for (const file of files) {
    if (!(await lstat(resolve(root, file))).isFile()) throw new Error(HookMessage.UnsafeSnapshot);
  }
  const clean = await prepareBatches(root, HookPreparation.clean, files, run);
  if (clean !== 0) {
    console.error(HookMessage.Unstaged);
    return clean;
  }
  const command =
    mode === HookPreparation.modes[0]
      ? HookPreparation.formatCode
      : HookPreparation.formatDocuments;
  const formatted = await prepareBatches(
    root,
    command,
    files.map((file) => HookFile.RelativePrefix + file),
    run,
  );
  if (formatted !== 0) return formatted;
  return prepareBatches(root, HookPreparation.stage, files, run);
}

async function prepareBatches(
  root: string,
  command: readonly string[],
  files: readonly string[],
  run: HookRunner,
): Promise<number> {
  for (let index = 0; index < files.length; index += HookPreparation.batch) {
    const code = await run(
      [...command, ...files.slice(index, index + HookPreparation.batch)],
      root,
    );
    if (code !== 0) return code;
  }
  return 0;
}

if (import.meta.main)
  process.exitCode = await prepareStaged(
    resolve(import.meta.dir, HookFile.RepositoryRoot),
    process.argv[2] ?? TextSymbol.Empty,
  );
