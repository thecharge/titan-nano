import { createHash } from "node:crypto";
import { copyFile, mkdir, rm } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  DashboardSettings,
  DeliverySettings,
  HookFile,
  PathPart,
  ShardSettings,
  Text,
} from "@titan/constants";
import { DeliveryMessages } from "@titan/messages";
import { mapCapped } from "@titan/streams";
import { type HookRunner, WeightsSchema } from "@titan/types";
import { commandStatus } from "./hook-process.ts";
import { mergeCoverage } from "./merge-coverage.ts";
import { selectOfflineTests } from "./offline-selection.ts";

async function prepareShard(root: string, index: number): Promise<number> {
  return Bun.spawn([process.execPath, ShardSettings.prepare], {
    cwd: root,
    env: { ...Bun.env, [ShardSettings.schemaVariable]: `${ShardSettings.schemaPrefix}${index}` },
    stdout: ShardSettings.quiet,
  }).exited;
}

async function runShard(root: string, group: readonly string[], index: number): Promise<number> {
  const { [ShardSettings.environment]: _shards, ...inherited } = Bun.env;
  const environment = {
    ...inherited,
    [ShardSettings.schemaVariable]: `${ShardSettings.schemaPrefix}${index}`,
  };
  const options = [
    ...DeliverySettings.arguments.map((option) =>
      option.startsWith(ShardSettings.coverageFlag)
        ? `${ShardSettings.coverageFlag}${ShardSettings.directory}${index}`
        : option,
    ),
    ShardSettings.timeout,
    ShardSettings.config,
    ShardSettings.junit,
    `${ShardSettings.junitFile}${index}${ShardSettings.junitSuffix}`,
  ];
  return Bun.spawn([process.execPath, DeliverySettings.test, ...options, ...group], {
    cwd: root,
    env: environment,
    stdout: ShardSettings.show,
    stderr: ShardSettings.show,
  }).exited;
}

async function balancedGroups(
  root: string,
  files: readonly string[],
  count: number,
): Promise<string[][]> {
  const weights = WeightsSchema.parse(await Bun.file(join(root, ShardSettings.weights)).json());
  const weight = (file: string) => weights[file] ?? ShardSettings.defaultWeight;
  const groups: string[][] = Array.from({ length: count }, () => []);
  const loads = groups.map(() => 0);
  for (const file of files
    .filter((name) => !ShardSettings.deferred.includes(name))
    .sort((a, b) => weight(b) - weight(a))) {
    const lightest = loads.indexOf(Math.min(...loads));
    groups[lightest]?.push(file);
    loads[lightest] = (loads[lightest] ?? 0) + weight(file);
  }
  return groups;
}

async function inputNames(root: string, pattern: string): Promise<string[]> {
  const names = await Array.fromAsync(new Bun.Glob(pattern).scan({ cwd: root, dot: true }));
  return names.filter((name) => !name.split(PathPart.Separator).includes(ShardSettings.skipped));
}

export async function inputsHash(root: string): Promise<string> {
  const groups = await mapCapped(
    [...ShardSettings.inputs],
    ShardSettings.inputs.length,
    (pattern) => inputNames(root, pattern),
  );
  const hash = createHash(Text.sha256);
  for (const name of groups.flat().sort())
    hash.update(name).update(await Bun.file(join(root, name)).bytes());
  return hash.digest(Text.hex);
}

function receiptPath(inputs: string, group: readonly string[]): string {
  const key = createHash(Text.sha256).update(inputs).update(group.join(ShardSettings.comma));
  return join(homedir(), ShardSettings.receipts, key.digest(Text.hex) + ShardSettings.report);
}

function shardReport(root: string, index: number): string {
  return join(root, `${ShardSettings.directory}${index}${ShardSettings.report}`);
}

async function restoreShard(root: string, receipt: string, index: number): Promise<boolean> {
  if (!(await Bun.file(receipt).exists())) return false;
  await mkdir(dirname(shardReport(root, index)), { recursive: true });
  await copyFile(receipt, shardReport(root, index));
  return true;
}

async function runCachedShard(
  root: string,
  group: readonly string[],
  index: number,
  inputs: string,
  restored: Set<number>,
): Promise<number> {
  const receipt = receiptPath(inputs, group);
  if (await restoreShard(root, receipt, index)) {
    restored.add(index);
    return 0;
  }
  const code = await runShard(root, group, index);
  if (code) return code;
  await mkdir(dirname(receipt), { recursive: true });
  await copyFile(shardReport(root, index), receipt);
  return 0;
}

async function runShards(root: string, files: readonly string[], count: number): Promise<number> {
  const groups = await balancedGroups(root, files, count);
  const inputs = await inputsHash(root);
  for (const [index, group] of groups.entries()) {
    if (await Bun.file(receiptPath(inputs, group)).exists()) continue;
    const prepared = await prepareShard(root, index);
    if (prepared) return prepared;
  }
  const restored = new Set<number>();
  const codes = await mapCapped(groups, groups.length, (group, index) =>
    runCachedShard(root, group, index, inputs, restored),
  );
  if (restored.size > 0)
    await rm(join(root, DashboardSettings.documentRoot), { recursive: true, force: true });
  codes.forEach((code, index) => {
    if (code) console.error(ShardSettings.failed, index, code);
  });
  const reports = await mapCapped(groups, groups.length, (_group, index) =>
    Bun.file(shardReport(root, index)).text(),
  );
  await Bun.write(join(root, ShardSettings.merged), mergeCoverage(reports));
  return codes.find((code) => code !== 0) ?? 0;
}

export async function runTests(
  root: string,
  selected: unknown,
  run: HookRunner = commandStatus,
): Promise<number> {
  const files = await selectOfflineTests(root, selected);
  console.log(DeliveryMessages.local);
  const shards = Math.min(Number(Bun.env[ShardSettings.environment] ?? 1), ShardSettings.maximum);
  const tests =
    shards > 1
      ? await runShards(root, files, shards)
      : await run(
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
