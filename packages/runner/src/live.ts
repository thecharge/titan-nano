import { dirname, relative, resolve } from "node:path";
import { ErrorCode, PathPart, RunFile } from "@titan/constants";
import { OperationalError } from "@titan/errors";
import { liveCandidateConflict, rollbackConflict } from "@titan/messages";
import type { DirectoryObserver, FileMap, NodeState, Run, Step } from "@titan/types";
import { fileIdentity, putBack, readTree } from "@titan/workspace";
import { verifyCandidate } from "./artifacts.ts";
import { liveRun, readRunSnapshot, scopeCovers, stepFolder, writePaths } from "./file-scope.ts";
import { isWorkerKey } from "./native-execution.ts";
import { verifyNativeReads } from "./native-files.ts";
import { withWriteInputs } from "./write-inputs.ts";

export { liveRun } from "./file-scope.ts";

export function scoped(run: Run, step: Step, files: FileMap): FileMap {
  if (!step.files || !liveRun(run)) return files;
  const listed = writePaths(run, step);
  return Object.fromEntries(
    Object.entries(files).filter(([path]) => listed.some((entry) => scopeCovers(entry, path))),
  );
}

export async function readLiveWriteTree(run: Run, step: Step): Promise<FileMap> {
  const paths = [...new Set(writePaths(run, step))];
  return readTree(run.project, run.config.value.limits, undefined, run.runtime_paths, paths);
}

function hasFileParent(files: FileMap, path: string): boolean {
  let parent = dirname(path);
  while (parent !== PathPart.Current) {
    if (Object.hasOwn(files, parent)) return true;
    parent = dirname(parent);
  }
  return false;
}

export function workPath(run: Run, state: NodeState, folder: string): string {
  return state.work ?? (liveRun(run) ? run.project : resolve(folder, RunFile.Work));
}

export async function verifyLiveCandidate(run: Run, candidate: string, step: Step): Promise<void> {
  if (!liveRun(run)) return;
  for (const [key, phase] of Object.entries(run.nodes[step.id]?.phases ?? {}))
    await verifyNativeReads(run, step, phase.file_reads ?? [], isWorkerKey(key));
  const limits = run.config.value.limits;
  const retained = await readTree(candidate, limits);
  const current = await readRunSnapshot(run, run.project);
  for (const path of new Set([...Object.keys(retained), ...Object.keys(current)]))
    if (fileIdentity(retained[path]) !== fileIdentity(current[path]))
      throw new OperationalError(ErrorCode.FileConflict, liveCandidateConflict(path));
}

export async function rollBack(
  run: Run,
  step: Step,
  restorePoint: string,
  candidate: string,
  preserveConcurrent = false,
): Promise<void> {
  const limits = run.config.value.limits;
  const before = scoped(
    run,
    step,
    await withWriteInputs(run, step, await readTree(restorePoint, limits)),
  );
  const after = scoped(run, step, await readTree(candidate, limits));
  const current = await readLiveWriteTree(run, step);
  const restored: FileMap = {};
  const removals: string[] = [];
  for (const path of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (fileIdentity(before[path]) === fileIdentity(after[path])) continue;
    if (fileIdentity(current[path]) !== fileIdentity(after[path]) || hasFileParent(current, path)) {
      if (preserveConcurrent) continue;
      throw new OperationalError(ErrorCode.FileConflict, rollbackConflict(path));
    }
    const entry = before[path];
    if (entry) restored[path] = entry;
    else removals.push(path);
  }
  await putBack(run.project, restored, removals);
}

export async function verifyCandidateScriptInputs(
  run: Run,
  step: Step,
  state: NodeState,
  workerKey: string,
  checksum: string,
  paths: readonly string[],
  watchDirectory?: DirectoryObserver,
): Promise<string[]> {
  const snapshot = resolve(stepFolder(run, step, state), workerKey, RunFile.Candidate);
  const limits = run.config.value.limits;
  const retained = await readTree(snapshot, limits);
  const expectedDirectories = await verifyCandidate(run, step, snapshot, retained, checksum);
  const names = paths.map((path) => relative(run.project, path) || PathPart.Current);
  const directories = new Set<string>();
  const current = await readTree(
    run.project,
    limits,
    undefined,
    run.runtime_paths,
    names,
    (path, includes) => {
      if (!directories.has(path)) watchDirectory?.(resolve(run.project, path), includes);
      directories.add(path);
    },
    run.omit_generated_workspace
      ? run.plan.nodes.flatMap((node) => [
          ...(node.files ?? []),
          ...(run.nodes[node.id]?.write_paths ?? []),
        ])
      : undefined,
  );
  for (const name of names)
    if (!directories.has(name) && !Object.hasOwn(retained, name))
      throw new OperationalError(ErrorCode.FileConflict, liveCandidateConflict(name));
  const relevant = (path: string) => names.some((name) => scopeCovers(name, path));
  const expected = new Set(expectedDirectories?.filter(relevant));
  for (const path of directories)
    if (expectedDirectories && relevant(path) && !expected.delete(path))
      throw new OperationalError(ErrorCode.FileConflict, liveCandidateConflict(path));
  for (const path of expected)
    throw new OperationalError(ErrorCode.FileConflict, liveCandidateConflict(path));
  const scopedNames = Object.keys(retained).filter(relevant);
  for (const name of new Set([...scopedNames, ...Object.keys(current)]))
    if (fileIdentity(retained[name]) !== fileIdentity(current[name]))
      throw new OperationalError(ErrorCode.FileConflict, liveCandidateConflict(name));
  return Object.keys(current).map((name) => resolve(run.project, name));
}
