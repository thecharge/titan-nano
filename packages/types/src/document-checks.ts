import { PlainFindingKind } from "@titan/constants";
import { z } from "zod";

export const PlainFindingSchema = z.strictObject({
  kind: z.enum(PlainFindingKind),
  file: z.string(),
  line: z.int().positive(),
  detail: z.string(),
});
export type PlainFinding = z.infer<typeof PlainFindingSchema>;
export const PlainResultSchema = z.strictObject({
  files: z.int().nonnegative(),
  findings: z.array(PlainFindingSchema),
});
export type PlainResult = z.infer<typeof PlainResultSchema>;

export const SpecificationFactsSchema = z.strictObject({
  requirements: z.int().nonnegative(),
  scenarios: z.map(z.string(), z.string()),
  errors: z.array(z.string()),
});
export type SpecificationFacts = z.infer<typeof SpecificationFactsSchema>;
export const SpecificationInputSchema = z.strictObject({
  name: z.string(),
  proposal: z.string(),
  design: z.string(),
  tasks: z.string(),
  specs: z.record(z.string(), z.string()),
  acceptance: z.string(),
});
export type SpecificationInput = z.infer<typeof SpecificationInputSchema>;

export type DocumentReader = (path: string) => Promise<string>;
