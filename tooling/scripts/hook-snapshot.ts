import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import {
  GitFileMode,
  GitHookArgument,
  GitHookFormat,
  HookCommand,
  HookEnvironment,
  HookFile,
  HookSkillLink,
} from "@titan/constants";
import { HookMessage } from "@titan/messages";
import { GitObjectSchema, type SnapshotAction } from "@titan/types";
import { cleanGitEnvironment, commandOutput } from "./hook-process.ts";

async function verifySnapshotLinks(
  root: string,
  entries: string,
  environment: NodeJS.ProcessEnv,
): Promise<void> {
  const inventory = new Map<string, readonly [string | undefined, string | undefined]>();
  for (const entry of entries.split(GitHookFormat.Null)) {
    if (!entry) continue;
    const tab = entry.indexOf(GitHookFormat.Tab);
    const [mode, , object] = entry.slice(0, tab).split(GitHookFormat.Whitespace);
    inventory.set(entry.slice(tab + 1), [mode, object]);
  }
  for (const [path, [mode, object]] of inventory) {
    if (mode === GitHookFormat.Submodule) throw new Error(HookMessage.UnsafeSnapshot);
    if (mode !== GitHookFormat.SymbolicLink) continue;
    const match = HookSkillLink.Alias.exec(path);
    if (match?.[0] !== path) throw new Error(HookMessage.UnsafeSnapshot);
    const skill = match[1];
    const expected = path.startsWith(HookSkillLink.PluginRoot)
      ? HookSkillLink.PluginTarget
      : HookSkillLink.HarnessTarget;
    const definition = inventory.get(
      HookSkillLink.CanonicalRoot + skill + HookSkillLink.Definition,
    );
    if (definition?.[0] !== GitFileMode.Regular) throw new Error(HookMessage.UnsafeSnapshot);
    const target = await commandOutput(
      [HookCommand.Git, ...GitHookArgument.ReadBlob, GitObjectSchema.parse(object)],
      { cwd: root, environment, raw: true },
    );
    if (target !== expected + skill) throw new Error(HookMessage.UnsafeSnapshot);
  }
}

export async function withGitSnapshot<T>(
  root: string,
  tree: string,
  action: SnapshotAction<T>,
): Promise<T> {
  const object = GitObjectSchema.parse(tree);
  const temporary = await mkdtemp(join(tmpdir(), HookFile.TemporaryPrefix));
  const directory = join(temporary, HookFile.Snapshot);
  const environment = {
    ...(await cleanGitEnvironment()),
    [HookEnvironment.Index]: join(temporary, HookFile.Index),
  };
  try {
    await mkdir(directory);
    const entries = await commandOutput([HookCommand.Git, ...GitHookArgument.Inventory, object], {
      cwd: root,
      environment,
      raw: true,
    });
    await verifySnapshotLinks(root, entries, environment);
    await commandOutput([HookCommand.Git, GitHookArgument.ReadTree, object], {
      cwd: root,
      environment,
    });
    await commandOutput(
      [HookCommand.Git, ...GitHookArgument.ExportIndex, GitHookArgument.Prefix + directory + sep],
      { cwd: root, environment },
    );
    return await action(directory);
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
