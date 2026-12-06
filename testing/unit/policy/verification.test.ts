import { expect, test } from "bun:test";
import { CoverageRecordSchema } from "@titan/types";
import { coverageGaps, parseCoverage } from "../../../tooling/scripts/coverage.ts";
import { inspectDataSchemas } from "../../../tooling/scripts/schema-shapes.ts";
import {
  coverageGapCases,
  coverageLimitCases,
  coverageLimitResult,
  invalidCoverageCases,
  schemaShapeCases,
  validCoverageCases,
} from "../../factories/verification.ts";

test.each(schemaShapeCases)("enforces schema ownership: %#", async ({ source, findings }) => {
  expect((await inspectDataSchemas({ "fixture.ts": source })).length).toBe(findings);
});

test.each(validCoverageCases.map((lines) => ({ lines })))(
  "reads a complete coverage record: %#",
  async ({ lines }) => {
    expect((await parseCoverage(lines)).length).toBe(1);
  },
);

test.each(invalidCoverageCases.map((lines) => ({ lines })))(
  "rejects ambiguous or incomplete coverage: %#",
  async ({ lines }) => {
    await expect(parseCoverage(lines)).rejects.toBeInstanceOf(Error);
  },
);

test.each(coverageGapCases)(
  "detects missing coverage: %#",
  ({ expected, hits, functions, gaps }) => {
    const record = CoverageRecordSchema.parse({
      file: "apps/server/src/main.ts",
      lines: { "1": hits },
      functionsFound: 1,
      functionsHit: functions,
    });
    expect(coverageGaps(expected, [record]).length).toBe(gaps);
  },
);

test.each(coverageLimitCases)(
  "enforces streamed coverage read limits: $kind $count",
  async ({ kind, count, expected }) => {
    await expect(coverageLimitResult(kind, count)).resolves.toBe(expected);
  },
);
