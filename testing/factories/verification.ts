import { CoverageReadLimit } from "@titan/constants";
import { parseCoverage } from "../../tooling/scripts/coverage.ts";

export const schemaShapeCases = [
  {
    source:
      "import { z } from 'zod'; const S = z.object({name: z.string()}); export type Data = z.infer<typeof S>;",
    findings: 0,
  },
  { source: "export type Contract = { run: () => Promise<void> };", findings: 0 },
  { source: "export interface Data { name: string; }", findings: 1 },
  { source: "export type Data = { count: number };", findings: 1 },
];

export const validCoverageCases = [
  ["SF:apps/server/src/main.ts", "DA:1,1", "FNF:1", "FNH:1", "end_of_record"],
  ["SF:packages/catalog/src/index.ts", "DA:2,3", "FNF:0", "FNH:0", "end_of_record"],
];
export const invalidCoverageCases = [
  ["SF:apps/server/src/main.ts", "DA:1,0", "DA:1,1", "FNF:1", "FNH:1", "end_of_record"],
  ["SF:apps/server/src/main.ts", "FNF:2", "FNF:1", "FNH:1", "end_of_record"],
  ["SF:apps/server/src/main.ts", "FNF:1", "FNH:0", "FNH:1", "end_of_record"],
  ["SF:apps/server/src/main.ts", "DA:1,1", "FNF:1", "FNH:1"],
];

export const coverageGapCases = [
  { expected: ["apps/server/src/main.ts"], hits: 1, functions: 1, gaps: 0 },
  { expected: [], hits: 0, functions: 0, gaps: 0 },
  { expected: ["apps/server/src/main.ts"], hits: 0, functions: 1, gaps: 1 },
  { expected: ["missing.ts"], hits: 1, functions: 1, gaps: 1 },
  { expected: ["apps/server/src/main.ts"], hits: 1, functions: 0, gaps: 1 },
];

export const coverageLimitCases = [
  { kind: "records", count: CoverageReadLimit.Records + 1, expected: "rejected" },
  { kind: "lines", count: CoverageReadLimit.Lines + 1, expected: "rejected" },
  { kind: "lineBytes", count: CoverageReadLimit.LineBytes + 1, expected: "rejected" },
] as const;

async function* streamedCoverageLines(kind: string, count: number) {
  if (kind === "lineBytes") {
    yield `SF:${"a".repeat(count)}`;
    return;
  }
  if (kind === "lines") {
    yield "SF:apps/server/src/main.ts";
    for (let index = 1; index <= count; index++) yield `DA:${index},1`;
    yield "end_of_record";
    return;
  }
  for (let index = 0; index < count; index++) {
    yield `SF:apps/server/src/file-${index}.ts`;
    yield "DA:1,1";
    yield "FNF:1";
    yield "FNH:1";
    yield "end_of_record";
  }
}

export async function coverageLimitResult(kind: string, count: number): Promise<string> {
  try {
    await parseCoverage(streamedCoverageLines(kind, count));
    return "accepted";
  } catch {
    return "rejected";
  }
}
