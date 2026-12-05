import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  AccountTokenMutations,
  AdmissionDispatchMutations,
  AdmissionStoreMutations,
  DashboardMutations,
  DiscoveryAccessMutations,
  MigrationMutations,
  MutationSettings,
  MutationTargets,
  OwnerAccessMutations,
  PeopleMutations,
  PipelineMutations,
  RequestAccessMutationTargets,
  RunMutations,
  SdkCloseMutations,
  StreamAccessMutations,
  StreamMutations,
  TemplateMutations,
} from "@titan/constants";
import { workspaceRoot } from "./commands.ts";
import { stageGuide } from "./documentation.ts";

export async function mutationCommand() {
  const child = Bun.spawn([process.execPath, "run", "test:mutation", "base"], {
    cwd: workspaceRoot,
    stdout: "ignore",
    stderr: "inherit",
    timeout: 90000,
  });
  try {
    const exit = await child.exited;
    if (exit !== 0 || child.signalCode) throw new Error("The mutation command failed.");
    const report = JSON.parse(await readFile(MutationSettings.result, "utf8"));
    const source = await readFile(MutationSettings.source);
    const runs = JSON.parse(await readFile(MutationTargets[1].result, "utf8"));
    const runSource = await readFile(MutationTargets[1].source);
    const streams = JSON.parse(await readFile(MutationTargets[2].result, "utf8"));
    const streamSource = await readFile(MutationTargets[2].source);
    const templates = JSON.parse(await readFile(MutationTargets[3].result, "utf8"));
    const templateSource = await readFile(MutationTargets[3].source);
    const migrations = JSON.parse(await readFile(MutationTargets[4].result, "utf8"));
    const migrationSource = await readFile(MutationTargets[4].source);
    const closedStreams = JSON.parse(await readFile(MutationTargets[5].result, "utf8"));
    const closedStreamSource = await readFile(MutationTargets[5].source);
    const pipeline = JSON.parse(await readFile(MutationTargets[6].result, "utf8"));
    const pipelineSource = await readFile(MutationTargets[6].source);
    const streamAccess = JSON.parse(await readFile(MutationTargets[7].result, "utf8"));
    const streamAccessSource = await readFile(MutationTargets[7].source);
    const admissionDispatch = JSON.parse(await readFile(MutationTargets[8].result, "utf8"));
    const admissionDispatchSource = await readFile(MutationTargets[8].source);
    const admissionStore = JSON.parse(await readFile(MutationTargets[9].result, "utf8"));
    const admissionStoreSource = await readFile(MutationTargets[9].source);
    const discoveryAccess = JSON.parse(await readFile(MutationTargets[10].result, "utf8"));
    const discoveryAccessSource = await readFile(MutationTargets[10].source);
    const people = JSON.parse(await readFile(MutationTargets[11].result, "utf8"));
    const peopleSource = await readFile(MutationTargets[11].source);
    const accountTokens = JSON.parse(await readFile(MutationTargets[12].result, "utf8"));
    const accountTokenSource = await readFile(MutationTargets[12].source);
    const ownerAccess = JSON.parse(await readFile(MutationTargets[13].result, "utf8"));
    const ownerAccessSource = await readFile(MutationTargets[13].source);
    return {
      accountTokens,
      accountTokenHash: createHash("sha256").update(accountTokenSource).digest("hex"),
      accountTokenExpected: AccountTokenMutations.map((entry) => ({
        id: entry.id,
        status: "killed",
      })),
      ownerAccess,
      ownerAccessHash: createHash("sha256").update(ownerAccessSource).digest("hex"),
      ownerAccessExpected: OwnerAccessMutations.map((entry) => ({
        id: entry.id,
        status: "killed",
      })),
      people,
      peopleHash: createHash("sha256").update(peopleSource).digest("hex"),
      peopleExpected: PeopleMutations.map((entry) => ({ id: entry.id, status: "killed" })),
      discoveryAccess,
      discoveryAccessHash: createHash("sha256").update(discoveryAccessSource).digest("hex"),
      discoveryAccessExpected: DiscoveryAccessMutations.map((entry) => ({
        id: entry.id,
        status: "killed",
      })),
      admissionDispatch,
      admissionDispatchHash: createHash("sha256").update(admissionDispatchSource).digest("hex"),
      admissionDispatchExpected: AdmissionDispatchMutations.map((entry) => ({
        id: entry.id,
        status: "killed",
      })),
      admissionStore,
      admissionStoreHash: createHash("sha256").update(admissionStoreSource).digest("hex"),
      admissionStoreExpected: AdmissionStoreMutations.map((entry) => ({
        id: entry.id,
        status: "killed",
      })),
      pipeline,
      pipelineHash: createHash("sha256").update(pipelineSource).digest("hex"),
      pipelineExpected: PipelineMutations.map((entry) => ({ id: entry.id, status: "killed" })),
      streamAccess,
      streamAccessHash: createHash("sha256").update(streamAccessSource).digest("hex"),
      streamAccessExpected: StreamAccessMutations.map((entry) => ({
        id: entry.id,
        status: "killed",
      })),
      closedStreams,
      closedStreamHash: createHash("sha256").update(closedStreamSource).digest("hex"),
      closedStreamExpected: SdkCloseMutations.map((entry) => ({ id: entry.id, status: "killed" })),
      migrations,
      migrationHash: createHash("sha256").update(migrationSource).digest("hex"),
      migrationExpected: MigrationMutations.map((entry) => ({ id: entry.id, status: "killed" })),
      templates,
      templateHash: createHash("sha256").update(templateSource).digest("hex"),
      templateExpected: TemplateMutations.map((entry) => ({ id: entry.id, status: "killed" })),
      report,
      runs,
      streams,
      streamHash: createHash("sha256").update(streamSource).digest("hex"),
      streamExpected: StreamMutations.map((entry) => ({ id: entry.id, status: "killed" })),
      runHash: createHash("sha256").update(runSource).digest("hex"),
      runExpected: RunMutations.map((entry) => ({ id: entry.id, status: "killed" })),
      hash: createHash("sha256").update(source).digest("hex"),
      expected: DashboardMutations.map((entry) => ({ id: entry.id, status: "killed" })),
    };
  } finally {
    child.kill();
    await child.exited;
  }
}

export async function accessMutationCommand() {
  const child = Bun.spawn([process.execPath, "run", "test:mutation", "request-access"], {
    cwd: workspaceRoot,
    stdout: "ignore",
    stderr: "inherit",
    timeout: 90000,
  });
  try {
    if ((await child.exited) !== 0 || child.signalCode)
      throw new Error("The access mutation command failed.");
    const actual = [];
    const expected = [];
    for (const target of RequestAccessMutationTargets) {
      const report = JSON.parse(await readFile(target.result, "utf8"));
      actual.push({
        baseline: report.baseline,
        sourceHash: report.sourceHash,
        mutants: report.mutants,
      });
      expected.push({
        baseline: "pass",
        sourceHash: createHash("sha256")
          .update(await readFile(target.source))
          .digest("hex"),
        mutants: target.mutants.map((entry) => ({ id: entry.id, status: "killed" })),
      });
    }
    return { actual, expected };
  } finally {
    child.kill();
    await child.exited;
  }
}

export async function stageMutationGuide(hash: string) {
  await stageGuide("dashboard-mutations", [
    "The end-to-end command ran the unchanged renderer tests, then eight isolated source mutations.",
    "All eight mutations caused test assertion failures. No build error or timeout counted as a kill.",
    `Renderer SHA-256: \`${hash}\`.`,
    `${RunMutations.length} run guard mutations and ${StreamMutations.length} SDK stream recovery mutations caused assertion failures after passing unchanged tests.`,
    "Four template field, output limit, and escaping mutations also caused assertion failures after passing unchanged tests.",
    "Four saved database change mutations also caused assertion failures after passing unchanged tests.",
    "Two SDK stream close mutations also caused assertion failures after passing unchanged tests.",
    "Three shared request and stream access mutations caused assertion failures after passing unchanged tests.",
    "A GET discovery query mutation also caused assertion failures after passing unchanged tests.",
    "Three shared request limit mutations caused assertion failures after passing unchanged tests.",
    "Two account issuer and audience mutations and two owner access mutations caused assertion failures after passing unchanged tests.",
    "Three request access mutations checked saved versions, current account links, and policy changes during an active write. Each caused assertion failures after passing unchanged tests.",
    "An unchanged test bundle can reuse a passing baseline with the exact same SHA-256 during this command. Every changed mutant still runs its own tests.",
    "Mutation checks for the full product remain unfinished.",
  ]);
}
