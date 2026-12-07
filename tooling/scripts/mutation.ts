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

const root = resolve(import.meta.dir, HookFile.RepositoryRoot);
const copy = join(dirname(root), MutationRun.copyName);
await run(
  [
    MutationRun.rsync,
    ...MutationRun.rsyncArguments,
    root + MutationRun.source,
    copy + MutationRun.source,
  ],
  root,
);
await run([...MutationRun.remove, join(copy, MutationRun.modules)], root);
await run(
  [...MutationRun.hardlink, join(root, MutationRun.modules), join(copy, MutationRun.modules)],
  root,
);
const code = await run([process.execPath, ...MutationRun.stryker], copy);
await run(
  [
    MutationRun.rsync,
    MutationRun.reportFlag,
    join(copy, MutationRun.report) + MutationRun.source,
    join(root, MutationRun.report) + MutationRun.source,
  ],
  root,
);
process.exitCode = code;
