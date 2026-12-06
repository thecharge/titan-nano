import { QaLayers, QaSettings } from "@titan/constants";
import { z } from "zod";

export const QaPlanSchema = z
  .array(
    z.strictObject({
      id: z.enum(QaLayers),
      commands: z
        .array(
          z
            .array(z.string().min(1).max(QaSettings.maximumText))
            .min(1)
            .max(QaSettings.maximumChecks),
        )
        .max(QaSettings.maximumChecks),
      tests: z
        .array(z.string().min(1).max(QaSettings.maximumText))
        .min(1)
        .max(QaSettings.maximumChecks),
      limits: z.string().min(1).max(QaSettings.maximumText),
    }),
  )
  .max(QaSettings.maximumLayers)
  .refine(
    (rows) =>
      rows.length === QaLayers.length &&
      new Set(rows.map((row) => row.id)).size === QaLayers.length,
  );
export const FunctionQualitySchema = z.strictObject({
  file: z.string(),
  line: z.int().positive(),
  statements: z.int().nonnegative(),
  branches: z.int().nonnegative(),
  tokens: z.int().nonnegative(),
  digest: z.string(),
});
export type FunctionQuality = z.infer<typeof FunctionQualitySchema>;

export const SastFindingSchema = z.strictObject({
  line: z.int().positive(),
  rule: z.string(),
});
export type SastFinding = z.infer<typeof SastFindingSchema>;

export const SastReportSchema = z.strictObject({
  files: z.int().nonnegative(),
  findings: z.array(z.string()),
});
export type SastReport = z.infer<typeof SastReportSchema>;
