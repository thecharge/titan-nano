import {
  DashboardImages,
  DashboardSettings,
  DocumentationSettings,
  PortableDocumentationSettings,
} from "@titan/constants";
import { z } from "zod";
import { DocumentationReceiptSchema } from "./dashboard.ts";
import { DocumentationManifestSchema } from "./documentation.ts";
export const PortableGuideSchema = z.strictObject({
  id: z.string(),
  input: z.string().max(DashboardSettings.documentLimit),
  output: z.string().max(DashboardSettings.documentLimit),
  receipt: DocumentationReceiptSchema,
});
export const PortableDocumentationSchema = z.strictObject({
  version: z.literal(PortableDocumentationSettings.version),
  manifest: DocumentationManifestSchema.nullable(),
  guides: z
    .array(PortableGuideSchema)
    .max(DocumentationSettings.producers)
    .refine((guides) => new Set(guides.map((guide) => guide.id)).size === guides.length),
  images: z.partialRecord(
    z.enum(DashboardImages),
    z.string().max(PortableDocumentationSettings.maximumBytes),
  ),
});
export type PortableDocumentation = z.infer<typeof PortableDocumentationSchema>;
export type PortableGuide = z.infer<typeof PortableGuideSchema>;
export type PortableDocumentationCache = { stamp: string; result: Promise<PortableDocumentation> };
export const VerifiedStageSchema = z.strictObject({
  guides: z.record(
    z.string(),
    z.strictObject({
      output: z.string().max(DashboardSettings.documentLimit),
      receipt: DocumentationReceiptSchema,
    }),
  ),
});
export type VerifiedStage = z.infer<typeof VerifiedStageSchema>;
