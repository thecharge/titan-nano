import { BoundaryReadLimit, PackageArchitecture } from "@titan/constants";
import { z } from "zod";
import { exactStringList } from "./validation.ts";

export const WorkspaceManifestSchema = z.object({
  name: z.string().min(1),
  dependencies: z.record(z.string(), z.string()).optional(),
  devDependencies: z.record(z.string(), z.string()).optional(),
  exports: z.record(z.string(), z.string()).optional(),
  bin: z.record(z.string(), z.string()).optional(),
});
export type WorkspaceManifest = z.infer<typeof WorkspaceManifestSchema>;
export const WorkspaceSourceSchema = z.strictObject({
  directory: z.string(),
  manifest: WorkspaceManifestSchema,
  sources: z.record(z.string(), z.string()),
});
export type WorkspaceSource = z.infer<typeof WorkspaceSourceSchema>;
export const BoundaryFindingSchema = z.strictObject({
  package: z.string(),
  file: z.string(),
  rule: z.string(),
  detail: z.string(),
});
export type BoundaryFinding = z.infer<typeof BoundaryFindingSchema>;
export const BoundaryReadLimitsSchema = z.strictObject({
  manifest_bytes: z
    .number()
    .int()
    .positive()
    .max(BoundaryReadLimit.ManifestBytes)
    .default(BoundaryReadLimit.ManifestBytes),
  source_bytes: z
    .number()
    .int()
    .positive()
    .max(BoundaryReadLimit.SourceBytes)
    .default(BoundaryReadLimit.SourceBytes),
  total_bytes: z
    .number()
    .int()
    .positive()
    .max(BoundaryReadLimit.TotalBytes)
    .default(BoundaryReadLimit.TotalBytes),
  max_workspaces: z
    .number()
    .int()
    .positive()
    .max(BoundaryReadLimit.Workspaces)
    .default(BoundaryReadLimit.Workspaces),
  max_sources: z
    .number()
    .int()
    .positive()
    .max(BoundaryReadLimit.Sources)
    .default(BoundaryReadLimit.Sources),
});
export type BoundaryReadLimitsInput = z.input<typeof BoundaryReadLimitsSchema>;

export const PackageArchitectureRootSchema = z.object({
  workspaces: z.object({ packages: exactStringList(PackageArchitecture.WorkspacePatterns) }),
});
export const ImportReferenceSchema = z.strictObject({
  specifier: z.string(),
  typeOnly: z.boolean(),
});
export type ImportReference = z.infer<typeof ImportReferenceSchema>;
