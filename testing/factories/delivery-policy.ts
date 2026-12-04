import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { Development } from "@titan/constants";
import { pendingMapScenarios } from "../../tooling/scripts/check-scenarios.ts";

export async function pendingMapsFixture(missing: string | null, archived: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-maps-"));
  try {
    const files: string[] = [Development.AcceptanceMap, Development.V2AcceptanceMap];
    if (archived) files.push("openspec/changes/archive/old-change/research/acceptance-map.tsv");
    for (const file of files) {
      if (file === missing) continue;
      await mkdir(dirname(join(root, file)), { recursive: true });
      await writeFile(join(root, file), "entry\tpending\n");
    }
    return await pendingMapScenarios(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
