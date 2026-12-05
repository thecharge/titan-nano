import { DocumentationSettings, Text } from "@titan/constants";
import { z } from "zod";
export const DocumentationManifestSchema = z.strictObject({
  version: z.literal(DocumentationSettings.version),
  producers: z
    .array(
      z.strictObject({
        id: z.string().regex(Text.keyPattern),
        scenario: z.string().min(1).max(DocumentationSettings.pathLength),
        input: z.string().min(1).max(DocumentationSettings.pathLength),
        stage: z.string().min(1).max(DocumentationSettings.pathLength),
        promotion: z.literal(DocumentationSettings.staged),
      }),
    )
    .min(1)
    .max(DocumentationSettings.producers)
    .refine((entries) => new Set(entries.map((entry) => entry.id)).size === entries.length)
    .refine((entries) => new Set(entries.map((entry) => entry.stage)).size === entries.length),
});

export type DocumentationProducer = z.infer<
  typeof DocumentationManifestSchema.shape.producers.element
>;
