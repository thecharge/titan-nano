import { CoverageReadLimit, CoverageRule } from "@titan/constants";
import { z } from "zod";

const count = z.int().nonnegative();
export const CoverageRecordSchema = z
  .strictObject({
    file: z.string().min(1),
    lines: z
      .record(z.string(), count)
      .refine((lines) => Object.keys(lines).length <= CoverageReadLimit.Lines),
    functionsFound: count,
    functionsHit: count,
  })
  .refine((record) => record.functionsHit <= record.functionsFound);
export type CoverageRecord = z.infer<typeof CoverageRecordSchema>;
export const CoverageGapSchema = z.strictObject({
  file: z.string(),
  rule: z.enum(CoverageRule),
  lines: z.array(count).max(CoverageReadLimit.Lines),
  missingFunctions: count,
});
export type CoverageGap = z.infer<typeof CoverageGapSchema>;
