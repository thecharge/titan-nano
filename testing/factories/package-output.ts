import type { PackageOutputOptions } from "@titan/types";
import { packageOutput } from "../../tooling/scripts/package-output.ts";
import { workspaceRoot } from "./commands.ts";

export async function outputFixture(source: string, limits: PackageOutputOptions = {}) {
  return packageOutput([process.execPath, "-e", source], workspaceRoot, limits);
}

import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export async function inheritedOutputFixture(timeout: number) {
  const root = await mkdtemp(join(tmpdir(), "titan-inherited-pipe-"));
  const record = join(root, "child.pid");
  const source = `const child=Bun.spawn([process.execPath,'-e','await Bun.sleep(5000)'],{stdout:'inherit',stderr:'ignore'});await Bun.write(${JSON.stringify(record)},String(child.pid));process.exit(0);`;
  const started = performance.now();
  let message = "";
  try {
    await outputFixture(source, { timeout_ms: timeout });
  } catch (error) {
    message = error instanceof Error ? error.message : String(error);
  } finally {
    try {
      const pid = Number(await readFile(record, "utf8"));
      process.kill(pid, "SIGKILL");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
  return { message, elapsed: performance.now() - started };
}
