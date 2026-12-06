import { join, resolve } from "node:path";
import { HookFile, ReadmeHydration } from "@titan/constants";
import { ReadmeHydrationMessages } from "@titan/messages";
import { atomicWrite, readFileBytes } from "@titan/streams";
import type { HookRunner } from "@titan/types";
import { commandStatus } from "./hook-process.ts";

export async function hydrateReadmes(
  root: string,
  run: HookRunner = commandStatus,
): Promise<number> {
  const paths = [...ReadmeHydration.protected, ...ReadmeHydration.outputs];
  if ((await run([...ReadmeHydration.clean, ...paths], root)) !== 0) {
    console.error(ReadmeHydrationMessages.unstaged);
    return 1;
  }
  const previous = new Map<string, Buffer>();
  for (const file of ReadmeHydration.outputs)
    previous.set(file, await readFileBytes(join(root, file), ReadmeHydration.bytes));
  let passed = false;
  try {
    await atomicWrite(
      join(root, ReadmeHydration.root),
      await readFileBytes(join(root, ReadmeHydration.input), ReadmeHydration.bytes),
    );
    const code = await run(ReadmeHydration.check, root);
    if (code !== 0) return code;
    passed = true;
    console.log(ReadmeHydrationMessages.complete);
    return 0;
  } finally {
    if (!passed) {
      await restoreReadmes(root, previous);
      console.error(ReadmeHydrationMessages.failed);
    }
  }
}

async function restoreReadmes(root: string, previous: ReadonlyMap<string, Buffer>): Promise<void> {
  for (const [file, contents] of previous) await atomicWrite(join(root, file), contents);
}

if (import.meta.main)
  process.exitCode = await hydrateReadmes(resolve(import.meta.dir, HookFile.RepositoryRoot));
