import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { HookFile, MutationRun, TextSymbol } from "@titan/constants";

async function run(command: readonly string[], cwd: string): Promise<number> {
  const [program = TextSymbol.Empty, ...rest] = command;
  return Bun.spawn([program, ...rest], {
    cwd,
    stdout: MutationRun.inherit,
    stderr: MutationRun.inherit,
  }).exited;
}

async function mutate(root: string, copy: string): Promise<number> {
  const copied = await run(
    [
      MutationRun.rsync,
      ...MutationRun.rsyncArguments,
      root + MutationRun.source,
      copy + MutationRun.source,
    ],
    root,
  );
  if (copied) return copied;
  const linked = await run(
    [...MutationRun.hardlink, join(root, MutationRun.modules), join(copy, MutationRun.modules)],
    root,
  );
  if (linked) return linked;
  const code = await run([process.execPath, ...MutationRun.stryker], copy);
  if (code) return code;
  await mkdir(join(root, MutationRun.report), { recursive: true });
  const reported = await run(
    [
      MutationRun.rsync,
      MutationRun.reportFlag,
      join(copy, MutationRun.report) + MutationRun.source,
      join(root, MutationRun.report) + MutationRun.source,
    ],
    root,
  );
  return reported;
}

const root = resolve(import.meta.dir, HookFile.RepositoryRoot);
const copy = await mkdtemp(join(dirname(root), MutationRun.copyPrefix));
try {
  process.exitCode = await mutate(root, copy);
} finally {
  await rm(copy, { recursive: true, force: true });
}
