import { z } from "zod";
export const FunctionQualitySchema = z.strictObject({
  file: z.string(),
  line: z.int().positive(),
  statements: z.int().nonnegative(),
  branches: z.int().nonnegative(),
  tokens: z.int().nonnegative(),
  digest: z.string(),
});
export type FunctionQuality = z.infer<typeof FunctionQualitySchema>;
