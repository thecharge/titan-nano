import { beforeAll, expect, test } from "bun:test";
import {
  packageDocumentationJourney,
  packageGuideCases,
  writePackageGuide,
} from "../../factories/package-guides.ts";

let observed: Awaited<ReturnType<typeof packageDocumentationJourney>>;
beforeAll(async () => {
  observed = await packageDocumentationJourney();
}, 15000);

test.each(packageGuideCases)(
  "generates the checked guide for $name",
  async ({ slug, directory, name }) => {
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
