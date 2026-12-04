import { mkdtemp, opendir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, posix, resolve } from "node:path";
import { verificationEnvironment } from "@titan/config";
import {
  FileEncoding,
  HookFile,
  PathPart,
  SpellingCommand,
  SpellingConfiguration,
  SpellingPolicy,
  TextSymbol,
} from "@titan/constants";
import { SpellingMessage } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import {
  type EnvironmentHookRunner,
  SpellingConfigurationSchema,
  type SpellingLimits,
  SpellingLimitsSchema,
  type SpellingScanState,
} from "@titan/types";
import { environmentCommandStatus } from "./hook-process.ts";

function privatePath(path: string): boolean {
  const parts = path.split(PathPart.Separator);
  return (
    parts.includes(SpellingPolicy.MetadataDirectory) ||
    parts.includes(SpellingPolicy.RunDirectory) ||
    parts.indexOf(SpellingPolicy.DeliveryDirectory) > 0 ||
    (path.startsWith(SpellingPolicy.DeliveryDirectory + PathPart.Separator) &&
      path !== SpellingPolicy.GeneratedDirectory &&
      !path.startsWith(SpellingPolicy.GeneratedDirectory + PathPart.Separator))
  );
}

async function* sourcePaths(
  directory: string,
  excluded: readonly Bun.Glob[],
  limits: SpellingLimits,
  state: SpellingScanState,
  parent: string = TextSymbol.Empty,
  depth = 0,
): AsyncGenerator<string> {
  for await (const entry of await opendir(resolve(directory, parent))) {
    if (++state.entries > limits.entries) throw new Error(SpellingMessage.Scope);
    const path = posix.join(parent, entry.name);
    if (
      privatePath(path) ||
      excluded.some((glob) => glob.match(path) || glob.match(path + PathPart.Separator))
    )
      continue;
    if (entry.isDirectory() && depth >= limits.depth) throw new Error(SpellingMessage.Scope);
    if (entry.isDirectory())
      yield* sourcePaths(directory, excluded, limits, state, path, depth + 1);
    else yield path;
  }
}

async function* spellingSources(
  directory: string,
  limits: SpellingLimits,
): AsyncGenerator<readonly [string, number]> {
  const excluded = SpellingConfiguration.ignorePaths.map((pattern) => new Bun.Glob(pattern));
  const patterns = SpellingConfiguration.files.map((pattern) => new Bun.Glob(pattern));
  for await (const file of sourcePaths(directory, excluded, limits, { entries: 0 })) {
    if (!patterns.some((pattern) => pattern.match(file))) continue;
    const bytes = await readFileBytes(resolve(directory, file), SpellingPolicy.MaximumBytes);
    if (SpellingPolicy.Directive.test(bytes.toString(FileEncoding.Utf8)))
      throw new Error(SpellingMessage.Directive);
    yield [file, bytes.byteLength];
  }
}

async function* spellingBatches(directory: string, limits: SpellingLimits) {
  let batch: string[] = [];
  let bytes = 0;
  for await (const [file, size] of spellingSources(directory, limits)) {
    if (size > limits.batch_bytes) throw new Error(SpellingMessage.Batch);
    if (
      batch.length &&
      (batch.length === limits.batch_files || bytes + size > limits.batch_bytes)
    ) {
      yield batch;
      batch = [];
      bytes = 0;
    }
    batch.push(file);
    bytes += size;
  }
  if (batch.length) yield batch;
}

async function checkBatches(
  directory: string,
  limits: SpellingLimits,
  run: EnvironmentHookRunner,
  environment: NodeJS.ProcessEnv,
): Promise<number> {
  for await (const batch of spellingBatches(directory, limits)) {
    const code = await run(
      [
        ...SpellingCommand,
        SpellingPolicy.FileArgument,
        ...batch.map((file) => resolve(directory, file)),
      ],
      directory,
      environment,
    );
    if (code !== 0) return code;
  }
  return 0;
}

export async function checkSpelling(
  directory = resolve(import.meta.dir, HookFile.RepositoryRoot),
  run: EnvironmentHookRunner = environmentCommandStatus,
  inherited?: NodeJS.ProcessEnv,
  input: unknown = {},
): Promise<number> {
  const limits = SpellingLimitsSchema.parse(input);
  SpellingConfigurationSchema.parse(
    JSON.parse(
      (
        await readFileBytes(resolve(directory, SpellingPolicy.File), SpellingPolicy.MaximumBytes)
      ).toString(FileEncoding.Utf8),
    ),
  );
  for await (const batch of spellingBatches(directory, limits)) void batch;
  const home = await mkdtemp(join(tmpdir(), SpellingPolicy.TemporaryPrefix));
  try {
    return await checkBatches(directory, limits, run, verificationEnvironment(home, inherited));
  } finally {
    await rm(home, { recursive: true, force: true });
  }
}

if (import.meta.main) process.exitCode = await checkSpelling();
