import { expect, test } from "bun:test";
import { functionQuality, qualityFindings } from "../../../tooling/scripts/check-quality.ts";
import { duplicateQualityCases, qualityCases } from "../../factories/quality.ts";

test.each(qualityCases)("checks measured function size and paths: %#", ({ source, findings }) => {
  expect(qualityFindings(functionQuality(source)).length).toBe(findings);
});

test.each(duplicateQualityCases)(
  "finds substantial matching function bodies: %#",
  ({ first, second, findings }) => {
    expect(
      qualityFindings(
        functionQuality(`function first() { ${first} } function second() { ${second} }`),
      ).length,
    ).toBe(findings);
  },
);
