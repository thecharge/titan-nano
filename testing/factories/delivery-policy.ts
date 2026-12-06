import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Development } from "@titan/constants";
import { pendingMapScenarios } from "../../tooling/scripts/check-scenarios.ts";

export async function pendingMapsFixture(missing: string | null, archived: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-maps-"));
  try {
    const files: string[] = [Development.V2AcceptanceMap];
    if (archived) files.push("openspec/changes/archive/old-change/research/acceptance-map.tsv");
    await writeMaps(root, files, missing);
    return await pendingMapScenarios(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function writeMaps(
  root: string,
  files: readonly string[],
  missing: string | null,
): Promise<void> {
  for (const file of files) {
    if (file === missing) continue;
    await mkdir(dirname(join(root, file)), { recursive: true });
    await writeFile(join(root, file), "entry\tpending\n");
  }
}
