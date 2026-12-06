import { createHash } from "node:crypto";
import { copyFile, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  AccountTokenMutations,
  AdmissionDispatchMutations,
  AdmissionStoreMutations,
  DashboardMutations,
  DiscoveryAccessMutations,
  MigrationMutations,
  MutationGroup,
  MutationSettings,
  MutationTargets,
  MutationTargetsByGroup,
  OwnerAccessMutations,
  ParallelMutationTargets,
  PeopleMutations,
  PipelineMutations,
  RunMutations,
  SdkCloseMutations,
  StreamAccessMutations,
  StreamMutations,
  TemplateMutations,
} from "@titan/constants";
import { readFileBytes, readResponseBytes } from "@titan/streams";
import { type MutationGroupName, MutationReportSchema, type MutationTarget } from "@titan/types";
import { workspaceRoot } from "./commands.ts";
import { stageGuide } from "./documentation.ts";

async function readMutationReport(file: string) {
  return MutationReportSchema.parse(
    JSON.parse((await readFileBytes(file, MutationSettings.limit)).toString()),
  );
}

export const mutationFailureCases = [
  { mode: "baseline", message: "The unchanged test bundle failed.", report: false },
  { mode: "survivor", message: "A mutation survived.", report: true },
  { mode: "build", message: "The mutation bundle could not be built.", report: false },
  { mode: "test-timeout", message: "The mutation test did not complete.", report: false },
  { mode: "hook-timeout", message: "The mutation test did not complete.", report: false },
  {
    mode: "runtime-error",
    message: "The mutation test failed before an assertion.",
    report: false,
  },
  { mode: "mixed-error", message: "The mutation test failed before an assertion.", report: false },
];

export async function refusedMutationCommand(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-mutation-refusal-"));
  let child: ReturnType<typeof Bun.spawn> | undefined;
  try {
    const target = ParallelMutationTargets[0];
    const source = await readFile(join(workspaceRoot, target.source));
    await mkdir(dirname(join(root, target.source)), { recursive: true });
    await mkdir(dirname(join(root, target.test)), { recursive: true });
    await copyFile(join(workspaceRoot, target.source), join(root, target.source));
    await symlink(join(workspaceRoot, "node_modules"), join(root, "node_modules"));
    const valid = [
      'import { expect, test } from "bun:test";',
      'import { mapCapped } from "../../../packages/streams/src/parallel.ts";',
      'test("Command refusal fixture", () => expect(typeof mapCapped).toBe("function"));',
    ].join("\n");
    const content = mutationFixtureSource(mode, valid);
    await writeFile(join(root, target.test), mode === "build" ? "export const = ;" : content);
    const running = Bun.spawn(
      [process.execPath, join(workspaceRoot, "tooling/scripts/test-mutation.ts"), "parallel-work"],
      { cwd: root, stdout: "ignore", stderr: "pipe", timeout: 15000 },
    );
    child = running;
    const output = new TextDecoder().decode(
      await readResponseBytes(new Response(running.stderr), 1048576),
    );
    const exit = await child.exited;
    if (child.signalCode) throw new Error("The mutation refusal fixture timed out.");
    const reportPath = join(root, target.result);
    const report = (await Bun.file(reportPath).exists())
      ? await readMutationReport(reportPath)
      : null;
    return {
      exit,
      output,
      report: report !== null,
      killed: report?.mutants.filter((entry) => entry.status === "killed").length ?? 0,
      unchanged: source.equals(await readFile(join(root, target.source))),
    };
  } finally {
    child?.kill();
    if (child) await child.exited;
    await rm(root, { recursive: true, force: true });
  }
}

function mutationFixtureSource(mode: string, valid: string): string {
  if (mode === "baseline") return valid.replace('"function"', '"not-a-function"');
  if (mode === "test-timeout")
    return valid.replace(
      'test("Command refusal fixture", () => expect(typeof mapCapped).toBe("function"));',
      'test("Command refusal fixture", async () => { if (!mapCapped.toString().includes("Math.min")) await Bun.sleep(200); expect(typeof mapCapped).toBe("function"); }, 50);',
    );
  if (mode === "hook-timeout")
    return `import { beforeEach } from "bun:test";\nbeforeEach(async () => { if (!mapCapped.toString().includes("Math.min")) await Bun.sleep(200); }, 50);\n${valid}`;
  if (mode === "mixed-error")
    return (
      mutationFixtureSource("runtime-error", valid) +
      '\ntest("Assertion failure beside runtime error", () => expect(mapCapped.toString().includes("Math.min")).toBe(true));'
    );
  if (mode === "runtime-error")
    return valid.replace(
      'test("Command refusal fixture", () => expect(typeof mapCapped).toBe("function"));',
      'test("Command refusal fixture", () => { if (!mapCapped.toString().includes("Math.min")) throw new TypeError("Mutation fixture stopped before an assertion."); expect(typeof mapCapped).toBe("function"); });',
    );
  return valid;
}

export async function mutationCommand() {
  const child = Bun.spawn([process.execPath, "run", "test:mutation", "base"], {
    cwd: workspaceRoot,
    stdout: "ignore",
    stderr: "inherit",
    timeout: 300000,
  });
  try {
    const exit = await child.exited;
    if (exit !== 0 || child.signalCode) throw new Error("The mutation command failed.");
    const report = await readMutationReport(MutationSettings.result);
    const source = await readFile(MutationSettings.source);
    const runs = await readMutationReport(MutationTargets[1].result);
    const runSource = await readFile(MutationTargets[1].source);
    const streams = await readMutationReport(MutationTargets[2].result);
    const streamSource = await readFile(MutationTargets[2].source);
    const templates = await readMutationReport(MutationTargets[3].result);
    const templateSource = await readFile(MutationTargets[3].source);
    const migrations = await readMutationReport(MutationTargets[4].result);
    const migrationSource = await readFile(MutationTargets[4].source);
    const closedStreams = await readMutationReport(MutationTargets[5].result);
    const closedStreamSource = await readFile(MutationTargets[5].source);
    const pipeline = await readMutationReport(MutationTargets[6].result);
    const pipelineSource = await readFile(MutationTargets[6].source);
    const streamAccess = await readMutationReport(MutationTargets[7].result);
    const streamAccessSource = await readFile(MutationTargets[7].source);
    const admissionDispatch = await readMutationReport(MutationTargets[8].result);
    const admissionDispatchSource = await readFile(MutationTargets[8].source);
    const admissionStore = await readMutationReport(MutationTargets[9].result);
    const admissionStoreSource = await readFile(MutationTargets[9].source);
    const discoveryAccess = await readMutationReport(MutationTargets[10].result);
    const discoveryAccessSource = await readFile(MutationTargets[10].source);
    const people = await readMutationReport(MutationTargets[11].result);
    const peopleSource = await readFile(MutationTargets[11].source);
    const accountTokens = await readMutationReport(MutationTargets[12].result);
    const accountTokenSource = await readFile(MutationTargets[12].source);
    const ownerAccess = await readMutationReport(MutationTargets[13].result);
    const ownerAccessSource = await readFile(MutationTargets[13].source);
    return {
      all: await inspectMutationReports(MutationTargets),
      accountTokens,
      accountTokenHash: createHash("sha256").update(accountTokenSource).digest("hex"),
      accountTokenExpected: AccountTokenMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      ownerAccess,
      ownerAccessHash: createHash("sha256").update(ownerAccessSource).digest("hex"),
      ownerAccessExpected: OwnerAccessMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      people,
      peopleHash: createHash("sha256").update(peopleSource).digest("hex"),
      peopleExpected: PeopleMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      discoveryAccess,
      discoveryAccessHash: createHash("sha256").update(discoveryAccessSource).digest("hex"),
      discoveryAccessExpected: DiscoveryAccessMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      admissionDispatch,
      admissionDispatchHash: createHash("sha256").update(admissionDispatchSource).digest("hex"),
      admissionDispatchExpected: AdmissionDispatchMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      admissionStore,
      admissionStoreHash: createHash("sha256").update(admissionStoreSource).digest("hex"),
      admissionStoreExpected: AdmissionStoreMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      pipeline,
      pipelineHash: createHash("sha256").update(pipelineSource).digest("hex"),
      pipelineExpected: PipelineMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      streamAccess,
      streamAccessHash: createHash("sha256").update(streamAccessSource).digest("hex"),
      streamAccessExpected: StreamAccessMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      closedStreams,
      closedStreamHash: createHash("sha256").update(closedStreamSource).digest("hex"),
      closedStreamExpected: SdkCloseMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      migrations,
      migrationHash: createHash("sha256").update(migrationSource).digest("hex"),
      migrationExpected: MigrationMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      templates,
      templateHash: createHash("sha256").update(templateSource).digest("hex"),
      templateExpected: TemplateMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      report,
      runs,
      streams,
      streamHash: createHash("sha256").update(streamSource).digest("hex"),
      streamExpected: StreamMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
      runHash: createHash("sha256").update(runSource).digest("hex"),
      runExpected: RunMutations.map((entry) => ({ id: entry.id, status: MutationSettings.killed })),
      hash: createHash("sha256").update(source).digest("hex"),
      expected: DashboardMutations.map((entry) => ({
        id: entry.id,
        status: MutationSettings.killed,
      })),
    };
  } finally {
    child.kill();
    await child.exited;
  }
}

export async function selectedMutationCommand(group: MutationGroupName) {
  const targets: readonly MutationTarget[] = MutationTargetsByGroup[group];
  const child = Bun.spawn([process.execPath, "run", "test:mutation", group], {
    cwd: workspaceRoot,
    stdout: "ignore",
    stderr: "inherit",
    timeout: 180000,
  });
  try {
    if ((await child.exited) !== 0 || child.signalCode)
      throw new Error("The selected mutation command failed.");
    return await inspectMutationReports(targets);
  } finally {
    child.kill();
    await child.exited;
  }
}

async function inspectMutationReports(targets: readonly MutationTarget[]) {
  const actual = [];
  const expected = [];
  for (const target of targets) {
    const report = await readMutationReport(target.result);
    actual.push({
      baseline: report.baseline,
      sourceHash: report.sourceHash,
      mutants: report.mutants,
    });
    expected.push({
      baseline: MutationSettings.pass,
      sourceHash: createHash("sha256")
        .update(await readFile(target.source))
        .digest("hex"),
      mutants: target.mutants.map((entry) => ({ id: entry.id, status: MutationSettings.killed })),
    });
  }
  return { actual, expected };
}

export async function stageMutationGuide(hash: string) {
  await stageGuide("dashboard-mutations", [
    "The end-to-end command ran the unchanged renderer tests, then eight isolated source mutations.",
    "All eight mutations caused test assertion failures. No build error or timeout counted as a kill.",
    `Renderer SHA-256: \`${hash}\`.`,
    `${RunMutations.length} run guard mutations and ${StreamMutations.length} SDK stream recovery mutations caused assertion failures after passing unchanged tests.`,
    `${TemplateMutations.length} template field, output limit, and escaping mutations caused assertion failures after passing unchanged tests.`,
    "Four saved database change mutations also caused assertion failures after passing unchanged tests.",
    "Two SDK stream close mutations also caused assertion failures after passing unchanged tests.",
    "Three shared request and stream access mutations caused assertion failures after passing unchanged tests.",
    "A GET discovery query mutation also caused assertion failures after passing unchanged tests.",
    "Three shared request limit mutations caused assertion failures after passing unchanged tests.",
    "Two account issuer and audience mutations and two owner access mutations caused assertion failures after passing unchanged tests.",
    "Three request access mutations checked saved versions, current account links, and policy changes during an active write. Each caused assertion failures after passing unchanged tests.",
    "An unchanged test bundle can reuse a passing baseline with the exact same SHA-256 during this command. Every changed mutant still runs its own tests.",
    "At most two source groups ran at once, with separate temporary test files. Each group retained its passing baseline and every registered mutation.",
    "Six broken parallel work rules caused assertion failures. They checked eager starts, skipped cleanup waits, replaced errors, lost empty errors, new work after failure, and changed input lists.",
    "Seven broken documentation rules caused assertion failures. They checked guide input, output and image hashes, the complete producer list, the total size limit, and image guide mappings.",
    "Five broken item writer rules caused test failures after unchanged tests passed. They checked sharing, knowledge ownership, removed grants, repeated writes, and locking during revocation.",
    "Two broken telemetry index rules caused test failures after unchanged tests passed. They removed the index or moved the workspace behind the sequence.",
    `${MutationTargetsByGroup[MutationGroup.artifacts].reduce((count, target) => count + target.mutants.length, 0)} artifact mutations checked checksums, byte limits, buffers, exclusive creation, read-only access, and link refusal. Each caused assertion failures after unchanged tests passed.`,
    "Five run input and paging mutations checked unique input limits, nested inputs, visible page size, and the next page. Each caused assertion failures after unchanged tests passed.",
    "Separate command fixtures refused a failed baseline, a surviving mutation, a failed build, test and hook timeouts, and a runtime error before an assertion. None reported a killed mutation or changed its source file.",
    "Mutation checks for the full product remain unfinished.",
  ]);
}

export function requiredMutationResult(
  result: Awaited<ReturnType<typeof mutationCommand>> | undefined,
) {
  if (!result) throw new Error("The mutation command did not finish.");
  return result;
}
