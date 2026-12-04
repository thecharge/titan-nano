import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { leaseProofConfiguration } from "@titan/config";
import { FileEncoding, HookFile, LeaseProof } from "@titan/constants";
import { LeaseProofMessages } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import {
  LeaseCheckSchema,
  type LeaseProofCase,
  LeaseProofReportSchema,
  type LeaseToolFiles,
} from "@titan/types";
import { buildLeaseCheck } from "./lease-proof-runtime.ts";
import { leaseProofSource } from "./lease-proof-source.ts";
import { checkedLeaseToolchain, executeLeaseProof, leaseHash } from "./lease-proof-tool.ts";

async function sourceFile(root: string, file: string): Promise<string> {
  return (await readFileBytes(resolve(root, file), LeaseProof.maximumBytes)).toString(
    FileEncoding.Utf8,
  );
}

async function proveSource(directory: string, binary: string, translated: string) {
  const file = join(directory, LeaseProof.translated);
  await writeFile(file, translated);
  return executeLeaseProof(binary, file, LeaseProof.verify);
}

async function brokenRule(
  root: string,
  directory: string,
  binary: string,
  source: string,
  template: string,
  index: number,
): Promise<LeaseProofCase> {
  const mutant = LeaseProof.mutants[index];
  const change = LeaseProof.brokenInputs[index];
  if (!mutant || !change || source.split(mutant.search).length !== 2)
    throw new Error(LeaseProofMessages.missingMutation);
  const broken = source.replace(mutant.search, mutant.replacement);
  const translated = leaseProofSource(broken, template);
  const execution = await proveSource(directory, binary, translated);
  if (
    execution.code !== LeaseProof.proofFailure ||
    !execution.output.includes(LeaseProof.refused) ||
    !execution.output.includes(LeaseProof.counterexample)
  )
    throw new Error(LeaseProofMessages.mutantSurvived);
  const witness = LeaseCheckSchema.parse({ ...LeaseProof.witness, ...change });
  const baseline = await buildLeaseCheck(
    await mkdtemp(join(directory, LeaseProof.temporary)),
    root,
    source,
  );
  const weakened = await buildLeaseCheck(
    await mkdtemp(join(directory, LeaseProof.temporary)),
    root,
    broken,
  );
  if (baseline(witness) || !weakened(witness)) throw new Error(LeaseProofMessages.witnessFailed);
  return {
    id: mutant.id,
    sourceHash: leaseHash(broken),
    translated,
    execution,
    witness: JSON.stringify(witness, (_key, value) =>
      typeof value === LeaseProof.integerType ? value.toString() : value,
    ),
  };
}

export async function checkLeaseProof(root: string, toolchain: string) {
  const binary = await checkedLeaseToolchain(toolchain);
  const source = await sourceFile(root, LeaseProof.source);
  const template = await sourceFile(root, LeaseProof.template);
  const translated = leaseProofSource(source, template);
  const directory = await mkdtemp(join(tmpdir(), LeaseProof.temporary));
  try {
    const baseline = await proveSource(directory, binary, translated);
    if (baseline.code !== 0 || !baseline.output.includes(LeaseProof.passed))
      throw new Error(LeaseProofMessages.checkFailed);
    const audit = await executeLeaseProof(
      binary,
      join(directory, LeaseProof.translated),
      LeaseProof.audit,
    );
    if (audit.code !== 0 || !audit.output.includes(LeaseProof.auditPassed))
      throw new Error(LeaseProofMessages.checkFailed);
    const runtimeDirectory = await mkdtemp(join(directory, LeaseProof.temporary));
    const accept = await buildLeaseCheck(runtimeDirectory, root, source);
    if (!accept(LeaseCheckSchema.parse(LeaseProof.witness)))
      throw new Error(LeaseProofMessages.witnessFailed);
    const mutants: LeaseProofCase[] = [];
    for (let index = 0; index < LeaseProof.mutants.length; index += 1)
      mutants.push(await brokenRule(root, directory, binary, source, template, index));
    const checkedFiles: LeaseToolFiles = [];
    for (const file of LeaseProof.checkedFiles)
      checkedFiles.push([file, leaseHash(await sourceFile(root, file))]);
    return LeaseProofReportSchema.parse({
      version: LeaseProof.version,
      sourceHash: leaseHash(source),
      templateHash: leaseHash(template),
      translatorHash: leaseHash(await sourceFile(root, LeaseProof.translator)),
      runnerHash: leaseHash(await sourceFile(root, LeaseProof.runner)),
      toolHash: leaseHash(await sourceFile(root, LeaseProof.tool)),
      toolManifest: LeaseProof.toolManifest,
      checkedFiles,
      runtimeHash: leaseHash(
        await readFileBytes(join(runtimeDirectory, LeaseProof.module), LeaseProof.maximumBytes),
      ),
      translated,
      baseline,
      audit,
      mutants,
      limits: LeaseProofMessages.limits,
    });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, HookFile.RepositoryRoot);
  const output = resolve(root, LeaseProof.output);
  await rm(output, { force: true });
  const report = await checkLeaseProof(root, leaseProofConfiguration(process.argv.slice(2)));
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify({
      sourceHash: report.sourceHash,
      proved: true,
      brokenRules: report.mutants.length,
    }),
  );
}
