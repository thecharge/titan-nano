import { TestCleanup, TestCleanupKind } from "@titan/constants";
import { z } from "zod";

export const TestCleanupLabelsSchema = z.record(z.string(), z.string()).nullable();
export const TestCleanupTargetSchema = z.object({
  kind: z.enum(TestCleanupKind),
  id: z.string().min(1).max(4096),
});
export type TestCleanupTarget = z.infer<typeof TestCleanupTargetSchema>;
export const TestCleanupTargetsSchema = z
  .array(TestCleanupTargetSchema)
  .max(TestCleanup.MaximumTargets);

export const TestCleanupManifestSchema = z.object({ name: z.literal(TestCleanup.ManifestName) });
export const TestCleanupRuntimeSchema = z.enum(TestCleanup.Runtimes);
