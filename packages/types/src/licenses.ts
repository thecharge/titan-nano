import { HookPackagePattern, LicensePolicy } from "@titan/constants";
import { z } from "zod";
export const LicenseManifestSchema = z.object({
  name: z.string().regex(HookPackagePattern),
  version: z.string().min(1),
  license: z.string().optional(),
  devDependencies: z.record(z.string().regex(HookPackagePattern), z.string()).default({}),
  dependencies: z.record(z.string().regex(HookPackagePattern), z.string()).default({}),
  optionalDependencies: z.record(z.string().regex(HookPackagePattern), z.string()).default({}),
  peerDependencies: z.record(z.string().regex(HookPackagePattern), z.string()).default({}),
  peerDependenciesMeta: z
    .record(z.string(), z.object({ optional: z.boolean().optional() }))
    .default({}),
});
export const LicenseTextSchema = z.strictObject({ file: z.string(), text: z.string() });
export const LicenseEntrySchema = z.strictObject({
  name: z.string(),
  version: z.string(),
  license: z.string(),
  texts: z.array(LicenseTextSchema),
});
export type LicenseEntry = z.infer<typeof LicenseEntrySchema>;

export type LicenseTexts = z.infer<typeof LicenseTextSchema>[];

export const LicenseReviewSchema = z.strictObject({
  name: z.string().regex(HookPackagePattern),
  version: z.string().min(1),
  license: z.enum(LicensePolicy.reviewTerms),
  digest: z.string().regex(/^[a-f0-9]{64}$/),
  source: z.url().startsWith(LicensePolicy.securePrefix),
  terms: z.url().startsWith(LicensePolicy.securePrefix),
  conditions: z.string().min(1),
});
export const LicenseReviewsSchema = z.array(LicenseReviewSchema).max(LicensePolicy.packages);
export type LicenseReview = z.infer<typeof LicenseReviewSchema>;
export const LicenseExceptionSchema = z.strictObject({
  name: z.string().regex(HookPackagePattern),
  version: z.string().min(1),
  reason: z.string().min(1),
});
export const LicenseExceptionsSchema = z.array(LicenseExceptionSchema).max(LicensePolicy.packages);
export type LicenseException = z.infer<typeof LicenseExceptionSchema>;
