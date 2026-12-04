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
