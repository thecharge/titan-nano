import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  AllMutationTargets,
  FileEncoding,
  MutationSettings,
  MutationTargetsByGroup,
  TextSymbol,
} from "@titan/constants";
import { dashboardMutationReport, MutationMessages } from "@titan/messages";
import { mapCapped, readFileBytes, readResponseBytes } from "@titan/streams";
import { MutationSelectionSchema, type MutationTarget } from "@titan/types";

async function bundle(directory: string, source: string, target: MutationTarget): Promise<string> {
  const fixture =
    MutationSettings.fixtureField in target
      ? await compileBundle(
          directory,
          source,
          target,
          target.fixture,
          null,
          MutationSettings.fixtureFilename,
        )
      : null;
  return compileBundle(directory, source, target, target.test, fixture, MutationSettings.filename);
}

async function compileBundle(
  directory: string,
  source: string,
  target: MutationTarget,
  entry: string,
  fixture: string | null,
  filename: string,
): Promise<string> {
  const result = await Bun.build({
    entrypoints: [resolve(entry)],
    target: MutationSettings.target,
    plugins: [
      {
        name: MutationSettings.baseline,
        setup(builder) {
          builder.onLoad({ filter: target.filter }, () => ({
            contents: source,
            loader: MutationSettings.loader,
          }));
          if (fixture && MutationSettings.fixtureField in target)
            builder.onLoad({ filter: target.fixtureFilter }, async () => ({
              contents: (await readFileBytes(resolve(target.fixture), MutationSettings.limit))
                .toString(FileEncoding.Utf8)
                .replaceAll(MutationSettings.fixtureMarker, JSON.stringify(fixture)),
              loader: MutationSettings.loader,
            }));
        },
      },
    ],
  }).catch(() => {
    throw new Error(MutationMessages.buildFailed);
  });
  const output = result.outputs[0];
  if (!result.success || !output || result.outputs.length !== 1)
    throw new Error(MutationMessages.buildFailed);
  const file = join(directory, filename);
  await writeFile(file, await output.text());
  return file;
}
async function execute(file: string, testName?: string) {
  const command = [process.execPath, MutationSettings.testCommand, file];
  if (testName) command.push(MutationSettings.testNameFlag + testName);
  const child = Bun.spawn(command, {
    stdout: MutationSettings.stdout,
    stderr: MutationSettings.stderr,
    timeout: MutationSettings.timeout,
  });
  try {
    const output = new TextDecoder().decode(
      await readResponseBytes(new Response(child.stderr), MutationSettings.limit),
    );
    const code = await child.exited;
    if (child.signalCode || MutationSettings.incompletePattern.test(output))
      throw new Error(MutationMessages.timeout);
    if (
      code === 1 &&
      output.includes(MutationSettings.ran) &&
      ((output.match(MutationSettings.assertionPattern)?.length ?? 0) === 0 ||
        (output.match(MutationSettings.assertionPattern)?.length ?? 0) !==
          Number(output.match(MutationSettings.resultPattern)?.[1] ?? 0) ||
        MutationSettings.errorPattern.test(output))
    )
      throw new Error(MutationMessages.noAssertion);
    return { code, output };
  } finally {
    child.kill();
    await child.exited;
  }
}
async function checkBaseline(file: string, testName?: string): Promise<void> {
  const baseline = await execute(file, testName);
  if (baseline.code !== 0 || !baseline.output.includes(MutationSettings.ran))
    throw new Error(MutationMessages.baselineFailed);
}

async function ensureBaseline(
  passed: Set<string>,
  hash: string,
  file: string,
  testName?: string,
): Promise<void> {
  const key = hash + (testName ?? TextSymbol.Empty);
  if (passed.has(key)) return;
  await checkBaseline(file, testName);
  passed.add(key);
}

function requireMutationSite(source: string, search: string, id: string): void {
  if (source.split(search).length !== 2) throw new Error(MutationMessages.missing + id);
}

async function targetMutations(
  target: MutationTarget,
  passedBaselines: Set<string>,
): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), MutationSettings.temporary));
  try {
    const source = await readFile(target.source, { encoding: FileEncoding.Utf8 });
    const baselineFile = await bundle(directory, source, target);
    const baselineHash = createHash(MutationSettings.sha256)
      .update(await readFile(baselineFile))
      .digest(MutationSettings.hex);
    const rows: Record<string, string>[] = [];
    for (const mutant of target.mutants) {
      const testName = MutationSettings.testNameField in mutant ? mutant.testName : undefined;
      await ensureBaseline(passedBaselines, baselineHash, baselineFile, testName);
      requireMutationSite(source, mutant.search, mutant.id);
      const result = await execute(
        await bundle(directory, source.replace(mutant.search, mutant.replacement), target),
        testName,
      );
      const status =
        result.code === 1 &&
        MutationSettings.resultPattern.test(result.output) &&
        result.output.includes(MutationSettings.ran)
          ? MutationSettings.killed
          : MutationSettings.survived;
      rows.push({ id: mutant.id, status });
      console.log(mutant.id, status);
    }
    const hash = createHash(MutationSettings.sha256).update(source).digest(MutationSettings.hex);
    await mkdir(dirname(target.result), { recursive: true });
    await writeFile(
      target.result,
      JSON.stringify(
        {
          scope: target.source,
          sourceHash: hash,
          baselineHash,
          baseline: MutationSettings.pass,
          mutants: rows,
        },
        null,
        2,
      ),
    );
    await writeFile(target.report, dashboardMutationReport(hash, rows, target.source));
    if (rows.some((row) => row.status !== MutationSettings.killed))
      throw new Error(MutationMessages.survived);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
async function main(): Promise<void> {
  const [group] = MutationSelectionSchema.parse(process.argv.slice(2));
  const targets = group ? MutationTargetsByGroup[group] : AllMutationTargets;
  const passedBaselines = new Set<string>();
  await mapCapped(targets, MutationSettings.parallelTargets, (target) =>
    targetMutations(target, passedBaselines),
  );
}
await main();
