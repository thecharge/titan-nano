import { beforeAll, expect, test } from "bun:test";
import { fileServerJourney, sourceFileCommand } from "../../factories/file-configuration.ts";
import { fixtureWorkspaceExists } from "../../factories/fixture-cleanup.ts";
import { fixtureCleanupJourney } from "../../factories/fixture-cleanup-cases.ts";
import {
  packageDocumentationJourney,
  packageGuideCases,
  writePackageGuide,
} from "../../factories/package-guides.ts";

let observed: Awaited<ReturnType<typeof packageDocumentationJourney>>;
let checkedCleanup = 0;
let checkedStartup = 0;
beforeAll(async () => {
  observed = await packageDocumentationJourney();
}, 15000);

test.each([
  { mode: "seeded", failures: 0 },
  { mode: "stop-error", failures: 1 },
])("checks test data cleanup before guide output: $mode", async ({ mode, failures }) => {
  expect(await fixtureCleanupJourney(mode)).toEqual({
    removed: true,
    preserved: true,
    sameClose: true,
    failures,
    unexpected: false,
  });
  checkedCleanup++;
});

test.each(["local", "container"])(
  "checks file startup cleanup before guide output: %s",
  async (mode) => {
    const source = await sourceFileCommand(mode);
    expect(source.code).toBe(0);
    expect(source.workspaceId).not.toBeNull();
    expect(await fixtureWorkspaceExists(String(source.workspaceId))).toBe(false);
    const child = await fileServerJourney(mode);
    expect(child.exit).toBe(0);
    expect(await fixtureWorkspaceExists(child.workspaceId)).toBe(false);
    checkedStartup++;
  },
);

test.each(packageGuideCases)(
  "generates the checked guide for $name",
  async ({ slug, directory, name }) => {
    expect(checkedCleanup).toBe(2);
    expect(checkedStartup).toBe(2);
    expect(observed.command.exit).toBe(0);
    expect(observed.command.status).toBe(200);
    expect(observed.same).toBe(true);
    expect(observed.parallel).toEqual([observed.recordId, observed.recordId]);
    expect(observed.title).toBe("Package guide skill");
    expect(observed.dashboard).toBe(200);
    expect(observed.openapi).toBe(200);
    expect(observed.telemetry.length).toBeGreaterThan(0);
    const guide = await writePackageGuide(slug, directory);
    expect(guide.generated).toStartWith(`# ${name}\n`);
    expect(guide.generated).not.toContain("{{results}}");
    expect(guide.status).toBe(200);
    expect(guide.page).toContain(name);
    expect(guide.page).toContain("The SDK created a skill.");
    expect(guide.page).not.toContain("This guide is not ready.");
  },
);
