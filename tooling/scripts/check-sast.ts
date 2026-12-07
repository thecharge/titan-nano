import { resolve } from "node:path";
import { HookFile, SemgrepRun } from "@titan/constants";
import { semgrepMissing } from "@titan/messages";

export async function runSemgrep(
  root: string,
  targets: readonly string[] = SemgrepRun.targets,
  rules: string = SemgrepRun.rules,
): Promise<number> {
  const executable = Bun.env[SemgrepRun.override] ?? Bun.which(SemgrepRun.executable);
  if (!executable) throw new Error(semgrepMissing);
  const excludes = SemgrepRun.excludes.flatMap((name) => [SemgrepRun.excludeFlag, name]);
  return Bun.spawn(
    [
      executable,
      ...SemgrepRun.args,
      SemgrepRun.configFlag,
      resolve(root, rules),
      ...excludes,
      ...targets,
    ],
    { cwd: root, stdout: SemgrepRun.inherit, stderr: SemgrepRun.inherit },
  ).exited;
}

if (import.meta.main)
  process.exitCode = await runSemgrep(resolve(import.meta.dir, HookFile.RepositoryRoot));
