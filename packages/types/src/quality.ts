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
        .min(1)
        .max(QaSettings.maximumChecks),
      tool: z.string().min(1).max(QaSettings.maximumText),
      tests: z
        .array(z.string().min(1).max(QaSettings.maximumText))
        .min(1)
        .max(QaSettings.maximumChecks),
      fixtures: z
        .array(z.string().min(1).max(QaSettings.maximumText))
        .max(QaSettings.maximumChecks),
      report: z.string().min(1).max(QaSettings.maximumText),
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

export const SemgrepReportSchema = z.object({
  results: z.array(z.object({ path: z.string().min(1) })),
  errors: z.array(z.unknown()).length(0),
  paths: z.object({ scanned: z.array(z.string().min(1)) }),
});
