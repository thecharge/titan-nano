import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import {
  AllMutationTargets,
  FileEncoding,
  MutationSettings,
  MutationTargetsByGroup,
} from "@titan/constants";
import { dashboardMutationReport, MutationMessages } from "@titan/messages";
import { mapCapped, readResponseBytes } from "@titan/streams";
import { MutationSelectionSchema, type MutationTarget } from "@titan/types";

async function bundle(directory: string, source: string, target: MutationTarget): Promise<string> {
  const result = await Bun.build({
    entrypoints: [resolve(target.test)],
    target: MutationSettings.target,
    plugins: [
      {
        name: MutationSettings.baseline,
        setup(builder) {
          builder.onLoad({ filter: target.filter }, () => ({
            contents: source,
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
  const file = join(directory, MutationSettings.filename);
  await writeFile(file, await output.text());
  return file;
}
async function execute(file: string) {
  const child = Bun.spawn([process.execPath, MutationSettings.testCommand, file], {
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
    if (!passedBaselines.has(baselineHash)) {
      const baseline = await execute(baselineFile);
      if (baseline.code !== 0 || !baseline.output.includes(MutationSettings.ran))
        throw new Error(MutationMessages.baselineFailed);
      passedBaselines.add(baselineHash);
    }
    const rows: Record<string, string>[] = [];
    for (const mutant of target.mutants) {
      if (source.split(mutant.search).length !== 2)
        throw new Error(MutationMessages.missing + mutant.id);
      const result = await execute(
        await bundle(directory, source.replace(mutant.search, mutant.replacement), target),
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
