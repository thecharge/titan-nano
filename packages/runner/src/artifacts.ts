import { relative, resolve } from "node:path";
import {
  BoardLimit,
  ErrorCode,
  ExecutionPhase,
  FileEncoding,
  IoLimit,
  PathPart,
  RunFile,
  ScriptExecution,
  StepStatus,
} from "@titan/constants";
import { all, hash } from "@titan/core";
import { OperationalError, TitanError } from "@titan/errors";
import { fileConflict, RunnerMessage, stepReference } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import {
  type FileMap,
  type NodeState,
  type Phase,
  type Run,
  SavedCommandCaptureSchema,
  type Step,
} from "@titan/types";
import { assertManifestBounds, exists, fileIdentity, readTree, treeHash } from "@titan/workspace";
import { liveRun } from "./file-scope.ts";
import { loadScriptCapture } from "./script-captures.ts";

function scriptCandidates(phases: Record<string, Phase>) {
  return Object.entries(phases)
    .flatMap(([key, phase]) => {
      if (
        !key.startsWith(ScriptExecution.CheckPrefix) &&
        !key.startsWith(ScriptExecution.ProofPrefix)
      )
        return [];
      const retained = SavedCommandCaptureSchema.safeParse(phase.answer).data?.candidate;
      return retained ? [{ phase, retained }] : [];
    })
    .sort((left, right) => left.retained.ordinal - right.retained.ordinal);
}

export function runParents(run: Run, step: Step): Set<string> {
  const result = new Set<string>();
  const visit = (node: Step): void => {
    for (const key of node.needs ?? []) {
      if (result.has(key)) continue;
      result.add(key);
      const parent = run.plan.nodes.find((entry) => entry.id === key);
      if (parent) visit(parent);
    }
  };
  visit(step);
  return result;
}
export async function assembleRun(run: Run, selected: Set<string>): Promise<FileMap> {
  const files = await readTree(run.base, run.config.value.limits);
  if ((await treeHash(files)) !== run.base_hash)
    throw new TitanError(ErrorCode.BaseChanged, RunnerMessage.BaseChanged);
  const owners = new Map<string, string>();
  const pending = await all(
    run.plan.nodes
      .filter((step) => selected.has(step.id))
      .map((step) => () => readSnapshot(run, step)),
  );
  const done = new Set<string>();
  while (pending.length) {
    const index = pending.findIndex(([step]) =>
      (step.needs ?? []).every((id) => !selected.has(id) || done.has(id)),
    );
    if (index < 0) throw new TitanError(ErrorCode.AssemblyCycle, RunnerMessage.AssemblyCycle);
    const entry = pending.splice(index, 1)[0];
    if (!entry) break;
    const [step, state, changed] = entry;
    mergeRun(run, step, state, files, changed, owners);
    assertManifestBounds(files, run.config.value.limits);
    done.add(step.id);
  }
  return files;
}
async function readSnapshot(run: Run, step: Step) {
  const state = run.nodes[step.id];
  if (!state?.snapshot || state.state !== StepStatus.Passed)
    throw new TitanError(ErrorCode.MissingSnapshot, step.id);
  const changed = await readTree(state.snapshot, run.config.value.limits);
  const postScript = scriptCandidates(state.phases).some(
    ({ retained }) => retained.path === relative(run.root, state.snapshot ?? PathPart.Current),
  );
  const folder = resolve(state.snapshot, PathPart.Parent, ...(postScript ? [PathPart.Parent] : []));
  if ((await currentCandidate(run, step, folder)) !== state.snapshot)
    throw new TitanError(ErrorCode.SnapshotChanged, step.id);
  await verifyCandidate(run, step, state.snapshot, changed);
  return [step, state, changed] as const;
}
function mergeRun(
  run: Run,
  step: Step,
  state: NodeState,
  files: FileMap,
  changed: FileMap,
  owners: Map<string, string>,
): void {
  const ancestors = runParents(run, step);
  for (const [path, checksum] of Object.entries(state.changes)) {
    const owner = owners.get(path);
    const value = changed[path];
    if (
      owner &&
      !liveRun(run) &&
      !ancestors.has(owner) &&
      fileIdentity(files[path]) !== fileIdentity(value)
    )
      throw new TitanError(ErrorCode.FileConflict, fileConflict(path, owner, step.id));
    if (checksum === null) delete files[path];
    else if (value !== undefined && fileIdentity(value) === checksum) files[path] = value;
    else throw new TitanError(ErrorCode.SnapshotChanged, stepReference(step.id, path));
    owners.set(path, step.id);
  }
}

export async function candidateChecksum(
  files: FileMap,
  directoryManifest?: Buffer,
): Promise<string> {
  const fileHash = await treeHash(files);
  return directoryManifest ? hash(JSON.stringify([fileHash, hash(directoryManifest)])) : fileHash;
}

export async function verifyCandidate(
  run: Run,
  step: Step,
  candidate: string,
  files?: FileMap,
  committed?: string,
): Promise<string[] | undefined> {
  const phases = run.nodes[step.id]?.phases ?? {};
  const selection = run.nodes[step.id]?.candidate_selection;
  const kept = selection?.candidates.find((entry) => entry.index === selection.kept);
  committed ??=
    scriptCandidates(phases).find(({ retained }) => retained.path === relative(run.root, candidate))
      ?.retained.hash ?? phases[kept?.phase ?? ExecutionPhase.Worker]?.candidate_hash;
  if (
    !(await exists(candidate)) ||
    !(await exists(resolve(candidate, PathPart.Parent, RunFile.CandidateHash)))
  )
    throw new TitanError(ErrorCode.MissingCheckpoint, step.id);
  files ??= await readTree(candidate, run.config.value.limits);
  const manifestPath = resolve(candidate, PathPart.Parent, RunFile.CandidateDirectories);
  const manifest = (await exists(manifestPath))
    ? await readFileBytes(manifestPath, BoardLimit.RecordBytes)
    : undefined;
  const checksum = await candidateChecksum(files, manifest);
  if (
    checksum !==
      (
        await readFileBytes(
          resolve(candidate, PathPart.Parent, RunFile.CandidateHash),
          IoLimit.HashBytes,
        )
      ).toString(FileEncoding.Utf8) ||
    (committed !== undefined && checksum !== committed)
  )
    throw new TitanError(ErrorCode.CheckpointChanged, step.id);
  if (!manifest) return undefined;
  const directories: unknown = JSON.parse(manifest.toString(FileEncoding.Utf8));
  if (
    !Array.isArray(directories) ||
    !directories.every((path) => typeof path === typeof PathPart.Current)
  )
    throw new TitanError(ErrorCode.CheckpointChanged, step.id);
  return directories;
}

export async function currentCandidate(
  run: Run,
  step: Step,
  folder: string,
  phases: Record<string, Phase> = run.nodes[step.id]?.phases ?? {},
): Promise<string> {
  if (
    Object.entries(phases).some(
      ([key, phase]) => key !== ExecutionPhase.Worker && phase.capture_pending,
    )
  )
    throw new OperationalError(ErrorCode.SnapshotChanged, RunnerMessage.CapturePending);
  let candidate = resolve(folder, RunFile.Candidate);
  const selection = run.nodes[step.id]?.candidate_selection;
  const kept = selection?.candidates.find((entry) => entry.index === selection.kept);
  let checksum =
    phases[kept?.phase ?? ExecutionPhase.Worker]?.candidate_hash ??
    (await treeHash(await readTree(candidate, run.config.value.limits)));
  await verifyCandidate(run, step, candidate, undefined, checksum);
  const receipts = scriptCandidates(phases);
  for (const [index, { phase, retained }] of receipts.entries()) {
    const expected = resolve(folder, phase.execution_id ?? PathPart.Current, RunFile.Candidate);
    if (
      !phase.completed ||
      !phase.execution_id ||
      retained.ordinal !== index + 1 ||
      retained.parent_hash !== checksum ||
      retained.path !== relative(run.root, expected)
    )
      throw new TitanError(ErrorCode.CheckpointChanged, step.id);
    candidate = expected;
    checksum = retained.hash;
    await loadScriptCapture(run, phase.answer);
    await verifyCandidate(run, step, candidate, undefined, checksum);
  }
  return candidate;
}

export async function verifyAttemptInput(run: Run, step: Step, input: string): Promise<FileMap> {
  if (!(await exists(input))) throw new TitanError(ErrorCode.MissingCheckpoint, step.id);
  if (liveRun(run)) return readTree(input, run.config.value.limits);
  const expected = await assembleRun(run, runParents(run, step));
  const files = await readTree(input, run.config.value.limits);
  if ((await treeHash(files)) !== (await treeHash(expected)))
    throw new TitanError(ErrorCode.CheckpointChanged, RunnerMessage.InputCheckpoint);
  return files;
}
