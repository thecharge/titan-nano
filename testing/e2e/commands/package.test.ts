import { beforeAll, expect, test } from "bun:test";
import { buildFixture } from "../../factories/build.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { archiveRefusalFixture, packedServerFixture } from "../../factories/release.ts";

beforeAll(async () => {
  await buildFixture();
});

test.each([
  { values: { TITAN_PORT: "7733" }, code: 0 },
  { values: { TITAN_WORKSPACE_NAME: "Packed server fixture" }, code: 0 },
  { values: { TITAN_HOST: "0.0.0.0" }, code: 1 },
  { values: { TITAN_DATABASE_URL: "sqlite:private.db" }, code: 1 },
])("executes the packed server with checked configuration: $values", async ({ values, code }) => {
  const result = await packedServerFixture(values);
  expect(result.code).toBe(code);
  expect(result.listing).toEqual([
    "package/LICENSE",
    "package/NOTICE",
    "package/THIRD_PARTY_NOTICES",
    "package/documentation.json",
    "package/main.js",
    "package/package.json",
  ]);
  expect(result.manifest.private).toBe(true);
  expect(result.manifest.dependencies).toBeUndefined();
  expect(result.leftovers).toEqual([]);
  expect(result.output).not.toContain("titan_fixture_only");
  await stageGuide("single-server-preview", [
    "The scenario built and packed the server, checked its file list, and ran its configuration command.",
    "The package passed its secret scan. The temporary source included a private fixture that was absent from the archive.",
    "The command result matched the expected result for the scenario configuration.",
    "No database, container, or external provider was used by this scenario.",
  ]);
});

test.each(["extra", "link", "scripts", "large", "secret", "concatenated", "documentation"])(
  "rejects an unsafe archive before promotion: %s",
  async (mode) => {
    await expect(archiveRefusalFixture(mode)).rejects.toThrow();
  },
);
