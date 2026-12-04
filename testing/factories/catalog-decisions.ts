import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { CatalogDecisionFile } from "@titan/constants";
import { checkCatalogDecisions } from "../../tooling/scripts/check-catalog-decisions.ts";

export async function catalogDecisionFixture(catalog: unknown, design: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-dependency-decisions-"));
  try {
    await mkdir(dirname(join(root, CatalogDecisionFile.Design)), { recursive: true });
    await writeFile(
      join(root, CatalogDecisionFile.Manifest),
      JSON.stringify({ workspaces: { catalog } }),
    );
    await writeFile(join(root, CatalogDecisionFile.Design), design);
    return await checkCatalogDecisions(root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
