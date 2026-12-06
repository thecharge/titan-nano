import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { BoundaryReadLimit, PackageReadme } from "@titan/constants";

import { checkPackageReadme } from "../../tooling/scripts/package-readmes.ts";

export function readmeFixture(name: string) {
  return (
    `# ${name}\n\n` +
    PackageReadme.Sections.map((section) => `${section}\n\nRead the checked source.\n`).join("\n")
  );
}

export async function savedPackageReadme(mode: string, name: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-readme-policy-"));
  try {
    const directory = mode === "root" ? "." : "packages/example";
    await mkdir(join(root, directory), { recursive: true });
    if (mode !== "missing")
      await writeFile(
        join(root, directory, PackageReadme.File),
        mode === "large"
          ? Buffer.alloc(BoundaryReadLimit.ManifestBytes + 1)
          : readmeFixture(mode === "wrong" ? "@titan/other" : name),
      );
    return await checkPackageReadme(root, directory, name);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
