import {
  CatalogKinds,
  Limits,
  VerificationLimits,
  VerificationOperations,
  VerificationProperties,
  VerificationStatuses,
  VerificationTools,
} from "@titan/constants";
import { z } from "zod";

const DigestSchema = z.string().regex(/^[a-f0-9]{64}$/);

export const VerificationPropertySchema = z.enum(VerificationProperties);
export const VerificationStatusSchema = z.enum(VerificationStatuses);

export const DryRunInputSchema = z.strictObject({
  itemId: z.uuid(),
  revision: z.int().positive().nullable().default(null),
});
export const DryRunDependencySchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  kind: z.enum(CatalogKinds),
  title: z.string().min(1),
});
export const DryRunPlanSchema = z.strictObject({
  itemId: z.uuid(),
  kind: z.enum(CatalogKinds),
  revision: z.int().positive(),
  digest: DigestSchema,
  requiredPermissions: z.array(z.string().min(1)),
  requiredTools: z.array(z.string().min(1)),
  dependencies: z.array(DryRunDependencySchema),
  estimatedBudget: z.int().nonnegative(),
  dispatched: z.literal(false),
  executed: z.literal(false),
  reservedBudget: z.literal(0),
  filesChanged: z.array(z.string()).max(0),
});
export type DryRunPlan = z.infer<typeof DryRunPlanSchema>;

export const VerifyInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  itemId: z.uuid(),
  revision: z.int().positive(),
  property: VerificationPropertySchema,
  status: VerificationStatusSchema,
  evidenceSummary: z.string().trim().min(1).max(Limits.instructions),
  proofSource: z.string().trim().min(1).max(Limits.title),
});
export const VerificationReportSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  itemId: z.uuid(),
  revision: z.int().positive(),
  contentDigest: DigestSchema,
  property: VerificationPropertySchema,
  status: VerificationStatusSchema,
  evidenceSummary: z.string().min(1),
  proofSource: z.string().min(1),
  authorId: z.uuid(),
  recordedAt: z.int().nonnegative(),
});
export type VerificationReport = z.infer<typeof VerificationReportSchema>;

export const PublishInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  itemId: z.uuid(),
  expectedRevision: z.int().positive(),
  requiredProperties: z
    .array(VerificationPropertySchema)
    .min(1)
    .max(VerificationLimits.maxRequiredProperties),
});
export const PublicationRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  itemId: z.uuid(),
  kind: z.enum(CatalogKinds),
  revision: z.int().positive(),
  contentDigest: DigestSchema,
  verifiedProperties: z.array(VerificationPropertySchema),
  publishedBy: z.uuid(),
  publishedAt: z.int().nonnegative(),
});
export type PublicationRecord = z.infer<typeof PublicationRecordSchema>;

export const ExportInputSchema = z.strictObject({
  itemId: z.uuid(),
  revision: z.int().positive().nullable().default(null),
  includeDependencies: z.boolean().default(true),
  maxBytes: z
    .int()
    .positive()
    .max(VerificationLimits.maxExportBytes)
    .default(VerificationLimits.maxExportBytes),
});
export const ExportEntrySchema = z.strictObject({
  id: z.uuid(),
  kind: z.enum(CatalogKinds),
  revision: z.int().positive(),
  digest: DigestSchema,
  state: z.string().min(1),
  content: z.record(z.string(), z.unknown()),
});
export const ExportBundleSchema = z.strictObject({
  rootId: z.uuid(),
  rootRevision: z.int().positive(),
  entries: z.array(ExportEntrySchema),
  byteLength: z.int().positive(),
  secretsExcluded: z.literal(true),
  redactedFieldCount: z.int().nonnegative(),
});
export type ExportBundle = z.infer<typeof ExportBundleSchema>;

export const SkillGuideInputSchema = z.strictObject({
  domain: z.string().trim().min(1).max(Limits.title).nullable().default(null),
  expectedContractDigest: DigestSchema.nullable().default(null),
});
export const SkillGuideSchema = z.strictObject({
  contractDigest: DigestSchema,
  operationCount: z.int().nonnegative(),
  authoritativeSource: z.literal(VerificationLimits.authoritativeSource),
  authoredTextCanAlterAuthority: z.literal(false),
  markdown: z.string().min(1),
});
export type SkillGuide = z.infer<typeof SkillGuideSchema>;

export const TelemetryContextSchema = z.strictObject({
  traceId: z.string().nullable(),
  parentSpanId: z.string().nullable(),
  correlationId: z.string().nullable(),
  rejectedSensitiveKeys: z.int().nonnegative(),
});
export type TelemetryContext = z.infer<typeof TelemetryContextSchema>;

export const VerificationReportRowsSchema = z.array(
  z.strictObject({ record: VerificationReportSchema }),
);
export const VerificationReplayRowsSchema = z.array(
  z.strictObject({ digest: DigestSchema, response: z.unknown() }),
);

export const DryRunResultSchema = z.strictObject({ result: DryRunPlanSchema });
export const VerifyResultSchema = z.strictObject({ result: VerificationReportSchema });
export const PublishResultSchema = z.strictObject({ result: PublicationRecordSchema });
export const ExportResultSchema = z.strictObject({ result: ExportBundleSchema });
export const SkillGuideResultSchema = z.strictObject({ result: SkillGuideSchema });

export const VerificationOperationSchemas = {
  [VerificationOperations.dryRun]: {
    toolName: VerificationTools[VerificationOperations.dryRun],
    input: DryRunInputSchema,
    output: DryRunResultSchema,
  },
  [VerificationOperations.verify]: {
    toolName: VerificationTools[VerificationOperations.verify],
    input: VerifyInputSchema,
    output: VerifyResultSchema,
  },
  [VerificationOperations.publish]: {
    toolName: VerificationTools[VerificationOperations.publish],
    input: PublishInputSchema,
    output: PublishResultSchema,
  },
  [VerificationOperations.exportItem]: {
    toolName: VerificationTools[VerificationOperations.exportItem],
    input: ExportInputSchema,
    output: ExportResultSchema,
  },
  [VerificationOperations.skillGuide]: {
    toolName: VerificationTools[VerificationOperations.skillGuide],
    input: SkillGuideInputSchema,
    output: SkillGuideResultSchema,
  },
} as const;
