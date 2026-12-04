import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { OfflineSelectionLimitsInput } from "@titan/types";
import { selectOfflineTests } from "../../tooling/scripts/offline-selection.ts";

export async function selectionFixture(
  selected: readonly string[],
  limits: OfflineSelectionLimitsInput = {},
  linked = false,
) {
  const root = await mkdtemp(join(tmpdir(), "titan-test-selection-"));
  try {
    for (const tier of ["unit", "integration", "e2e"]) {
      const file = join(root, "testing", tier, "case.test.ts");
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, "export {};\n");
    }
    if (linked)
      await symlink(
        join(root, "testing/unit/case.test.ts"),
        join(root, "testing/unit/link.test.ts"),
      );
    return await selectOfflineTests(root, selected, limits);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
