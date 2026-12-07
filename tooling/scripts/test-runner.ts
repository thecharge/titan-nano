import { join, resolve } from "node:path";
import { DeliverySettings, HookFile, ShardSettings } from "@titan/constants";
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

async function runShards(root: string, files: readonly string[], count: number): Promise<number> {
  const groups = await balancedGroups(root, files, count);
  for (const index of groups.keys()) {
    const prepared = await prepareShard(root, index);
    if (prepared) return prepared;
  }
  const codes = await mapCapped(groups, groups.length, (group, index) =>
    runShard(root, group, index),
  );
  codes.forEach((code, index) => {
    if (code) console.error(ShardSettings.failed, index, code);
  });
  const reports = await mapCapped(groups, groups.length, (_group, index) =>
    Bun.file(join(root, `${ShardSettings.directory}${index}${ShardSettings.report}`)).text(),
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
