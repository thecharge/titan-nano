import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LicenseReviewsSchema } from "@titan/types";
import {
  dependencyLicenses,
  dependencyNotices,
  licenseDigest,
  licenseProblems,
} from "../../tooling/scripts/licenses.ts";

export function reviewedLicense(license: string) {
  const entry = {
    name: "fixture-dependency",
    version: "1.0.0",
    license,
    texts: [{ file: "LICENSE", text: "Synthetic retained license text." }],
  };
  const review = {
    name: entry.name,
    version: entry.version,
    license,
    digest: licenseDigest(entry),
    source: "https://example.com/fixture-source",
    terms: "https://example.com/fixture-terms",
    conditions: "Keep the unchanged source and notices.",
  };
  return { entry, reviews: LicenseReviewsSchema.parse([review]) };
}

export async function licenseFixture(license: string, mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-license-test-"));
  try {
    await writeFile(
      join(root, "package.json"),
      JSON.stringify({
        name: "fixture-root",
        version: "1.0.0",
        dependencies: { "fixture-dependency": "1.0.0" },
      }),
    );
    await writeFile(join(root, "bun.lock"), "synthetic lock input");
    const dependency = join(root, "node_modules/fixture-dependency");
    await mkdir(dependency, { recursive: true });
    await writeFile(
      join(dependency, "package.json"),
      JSON.stringify({
        name: mode === "spoof" ? "fixture-root" : "fixture-dependency",
        version: "1.0.0",
        license,
        dependencies: mode === "transitive" ? { "missing-dependency": "1.0.0" } : {},
      }),
    );
    if (mode === "symlink") await symlink(join(root, "bun.lock"), join(dependency, "LICENSE"));
    else if (mode !== "missing")
      await writeFile(
        join(dependency, mode === "prefixed" ? "ROME-LICENSE-MIT" : "LICENSE"),
        "Synthetic retained license text. \r\n",
      );
    const entries = await dependencyLicenses(root);
    const output = (await dependencyNotices(root)).toString();
    return { entries, output, problems: licenseProblems(entries) };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export function changedLicense(field: string) {
  const { entry, reviews } = reviewedLicense("MPL-2.0");
  const changed = structuredClone(entry);
  if (field === "name") changed.name = "another-dependency";
  if (field === "version") changed.version = "2.0.0";
  if (field === "license") changed.license = "GPL-3.0-only";
  if (field === "text") changed.texts[0] = { file: "LICENSE", text: "Changed terms" };
  if (field === "missing") changed.texts = [];
  return { changed, reviews };
}
