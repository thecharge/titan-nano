import { resolve } from "node:path";
import { PathPart, RunFile, WorkspaceModeSetting } from "@titan/constants";
import type {
  DirectoryObserver,
  FileMap,
  NodeState,
  Run,
  SecretScannerFactory,
  Step,
} from "@titan/types";
import { readTree } from "@titan/workspace";

export function liveRun(run: Run): boolean {
  const mode = run.config.value.workspace?.mode ?? WorkspaceModeSetting.Live;
  return mode === WorkspaceModeSetting.Live;
}

export function scopeCovers(entry: string, path: string): boolean {
  return (
    entry === PathPart.Current || path === entry || path.startsWith(entry + PathPart.Separator)
  );
}

export function writePaths(run: Run, step: Step): string[] {
  if (!step.files) return [PathPart.Current];
  return [...step.files, ...(run.nodes[step.id]?.write_paths ?? [])];
}

export function readRunSnapshot(
  run: Run,
  root: string,
  scanner?: SecretScannerFactory,
  observeDirectory?: DirectoryObserver,
): Promise<FileMap> {
  const limits = run.config.value.limits;
  const included = run.omit_generated_workspace
    ? run.plan.nodes.flatMap((step) => [
        ...(step.files ?? []),
        ...(run.nodes[step.id]?.write_paths ?? []),
      ])
    : undefined;
  return readTree(root, limits, scanner, run.runtime_paths, undefined, observeDirectory, included);
}

export function stepFolder(run: Run, step: Step, state: NodeState): string {
  const folder = resolve(
    run.root,
    RunFile.Steps,
    step.id,
    `${RunFile.AttemptPrefix}${state.attempt}`,
  );
  const generation = state.reconciliations?.length ?? 0;
  return generation ? resolve(folder, `${RunFile.ReconciliationPrefix}${generation}`) : folder;
}
