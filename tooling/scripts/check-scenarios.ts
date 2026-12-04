import { join, resolve } from "node:path";
import { Development, DocumentCheck, HookFile, TextSymbol } from "@titan/constants";
import { documentCheckLimit, pendingScenarios } from "@titan/messages";
import { checkSpecifications } from "./check-specs.ts";
import { documentReader } from "./document-reader.ts";

export function pendingScenarioCount(map: string): number {
  return map.split(TextSymbol.Newline).filter((line) => line.endsWith(Development.PendingSuffix))
    .length;
}

export async function pendingMapScenarios(root: string): Promise<number> {
  const required = new Set<string>([Development.AcceptanceMap, Development.V2AcceptanceMap]);
  const read = documentReader();
  let files = 0;
  let pending = 0;
  for await (const file of new Bun.Glob(Development.AcceptanceGlob).scan({
    cwd: root,
    onlyFiles: true,
    followSymlinks: false,
  })) {
    if (++files > DocumentCheck.Files) throw new Error(documentCheckLimit);
    required.delete(file);
    pending += pendingScenarioCount(await read(join(root, file)));
  }
  if (required.size !== 0) throw new Error(documentCheckLimit);
  return pending;
}

export async function checkScenarios(
  root = resolve(import.meta.dir, HookFile.RepositoryRoot),
  release = false,
): Promise<number> {
  const code = await checkSpecifications(root);
  if (code !== 0) return code;
  const pending = await pendingMapScenarios(root);
  console.log(pendingScenarios(pending));
  return release && pending > 0 ? 1 : 0;
}

if (import.meta.main)
  process.exitCode = await checkScenarios(
    undefined,
    process.argv.includes(Development.ReleaseFlag),
  );
