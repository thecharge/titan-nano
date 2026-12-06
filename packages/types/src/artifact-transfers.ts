import {
  ArtifactIndexSettings,
  ArtifactTransferLimits,
  ArtifactTransferOperations,
  ArtifactTransferTools,
  Limits,
  S3Providers,
  Text,
} from "@titan/constants";
import { z } from "zod";
import { ArtifactRecordSchema } from "./artifact-index.ts";

export const ArtifactUploadSessionSchema = z.strictObject({
  uploadId: z.uuid(),
  artifactId: z.uuid(),
  revision: z.int().positive(),
  rootId: z.uuid(),
  objectKey: z.uuid(),
  expectedBytes: z.int().nonnegative(),
  expectedChecksum: z.string().regex(Text.digestPattern),
  quotaBytes: z.int().nonnegative(),
  state: z.string(),
});
export type ArtifactUploadSession = z.infer<typeof ArtifactUploadSessionSchema>;

export const ArtifactRangeReadSchema = z.strictObject({
  notModified: z.boolean(),
  start: z.int().nonnegative(),
  end: z.int().nonnegative(),
  totalBytes: z.int().nonnegative(),
  checksum: z.string().regex(Text.digestPattern),
  dataBase64: z.string(),
});
export type ArtifactRangeRead = z.infer<typeof ArtifactRangeReadSchema>;
export type ArtifactByteWriter = (
  location: string,
  objectKey: string,
  bytes: Uint8Array,
) => Promise<void>;
export type ArtifactRangeReader = (
  location: string,
  objectKey: string,
  start: number,
  end: number | null,
  ifNoneMatch: string | null,
) => Promise<ArtifactRangeRead>;

export const ArtifactRecoveryReportSchema = z.strictObject({
  failedUploads: z.array(z.uuid()),
  cleanedDeletions: z.array(z.uuid()),
  backupVerified: z.boolean(),
  missingObjects: z.array(z.uuid()),
});
export type ArtifactRecoveryReport = z.infer<typeof ArtifactRecoveryReportSchema>;

export const S3CheckInputSchema = z.strictObject({
  provider: z.enum(S3Providers),
  endpoint: z.string().trim().min(1).max(Limits.title),
  bucket: z.string().trim().min(1).max(Limits.title),
});
export type S3CheckInput = z.infer<typeof S3CheckInputSchema>;

export const S3CheckResultSchema = z.strictObject({
  provider: z.enum(S3Providers),
  endpoint: z.string(),
  bucket: z.string(),
  verified: z.boolean(),
  supportsRange: z.boolean(),
  checksumVerified: z.boolean(),
});
export type S3CheckResult = z.infer<typeof S3CheckResultSchema>;

export const ArtifactUploadStartSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  rootId: z.uuid(),
  name: z.string().trim().min(1).max(ArtifactIndexSettings.nameLength),
  mediaType: z.string().trim().min(1).max(ArtifactIndexSettings.mediaTypeLength),
  expectedBytes: z.int().nonnegative().max(ArtifactTransferLimits.maxInlineBytes),
  expectedChecksum: z.string().regex(Text.digestPattern),
  quotaBytes: z.int().nonnegative().default(ArtifactTransferLimits.defaultQuotaBytes),
  tags: z
    .array(z.string().trim().min(1).max(ArtifactIndexSettings.tagLength))
    .max(ArtifactIndexSettings.tagCount)
    .default([]),
  metadata: z.record(z.string(), z.string()).default({}),
});

export const ArtifactUploadCompleteSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  uploadId: z.uuid(),
  dataBase64: z.string().max(ArtifactTransferLimits.maxInlineBytes * 2),
});

export const ArtifactUploadCancelSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  uploadId: z.uuid(),
});

export const ArtifactDownloadRangeSchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  start: z.int().nonnegative().default(0),
  end: z.int().nonnegative().nullable().default(null),
  ifNoneMatch: z.string().regex(Text.digestPattern).nullable().default(null),
});

export const ArtifactUpdateMetadataSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  id: z.uuid(),
  name: z.string().trim().min(1).max(ArtifactIndexSettings.nameLength),
  tags: z
    .array(z.string().trim().min(1).max(ArtifactIndexSettings.tagLength))
    .max(ArtifactIndexSettings.tagCount),
  metadata: z.record(z.string(), z.string()),
});

export const ArtifactDeleteSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  id: z.uuid(),
});

export const ArtifactBackupEntrySchema = z.strictObject({
  artifactId: z.uuid(),
  revision: z.int().positive(),
  checksum: z.string().regex(Text.digestPattern),
});
export type ArtifactBackupEntry = z.infer<typeof ArtifactBackupEntrySchema>;

export const ArtifactRecoverSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  backupManifest: z
    .array(ArtifactBackupEntrySchema)
    .max(ArtifactTransferLimits.maxBackupEntries)
    .default([]),
});

export const ArtifactUploadStartResultSchema = z.strictObject({
  result: ArtifactUploadSessionSchema,
});
export const ArtifactRecordResultSchema = z.strictObject({
  result: ArtifactRecordSchema,
});
export const ArtifactDownloadRangeResultSchema = z.strictObject({
  result: ArtifactRangeReadSchema,
});
export const ArtifactRecoveryResultSchema = z.strictObject({
  result: ArtifactRecoveryReportSchema,
});
export const S3CheckOutputSchema = z.strictObject({
  result: S3CheckResultSchema,
});

export const RootLocationRowsSchema = z.array(
  z.strictObject({
    id: z.uuid(),
    scope: z.string(),
    scopeId: z.uuid(),
    ownerId: z.uuid(),
    projectId: z.uuid().nullable(),
    location: z.string(),
    active: z.boolean(),
  }),
);
export const UploadRowsSchema = z.array(
  z.strictObject({
    id: z.uuid(),
    artifactId: z.uuid(),
    revision: z.int().positive(),
    rootId: z.uuid(),
    objectKey: z.uuid(),
    ownerId: z.uuid(),
    expectedBytes: z.coerce.number().int().nonnegative(),
    expectedChecksum: z.string().regex(Text.digestPattern),
    quotaBytes: z.coerce.number().int().nonnegative(),
    state: z.string(),
  }),
);
export const RevisionObjectRowsSchema = z.array(
  z.strictObject({
    rootId: z.uuid(),
    objectKey: z.uuid(),
    checksum: z.string().regex(Text.digestPattern),
    bytes: z.coerce.number().int().nonnegative(),
    location: z.string(),
  }),
);
export const PendingUploadRowsSchema = z.array(
  z.strictObject({ id: z.uuid(), artifactId: z.uuid(), revision: z.int().positive() }),
);
export const IdRowsSchema = z.array(z.strictObject({ id: z.uuid() }));
export const ArtifactTransferReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const ArtifactTransferOperationSchemas = {
  [ArtifactTransferOperations.uploadStart]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.uploadStart],
    input: ArtifactUploadStartSchema,
    output: ArtifactUploadStartResultSchema,
  },
  [ArtifactTransferOperations.uploadComplete]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.uploadComplete],
    input: ArtifactUploadCompleteSchema,
    output: ArtifactRecordResultSchema,
  },
  [ArtifactTransferOperations.uploadCancel]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.uploadCancel],
    input: ArtifactUploadCancelSchema,
    output: ArtifactUploadStartResultSchema,
  },
  [ArtifactTransferOperations.downloadRange]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.downloadRange],
    input: ArtifactDownloadRangeSchema,
    output: ArtifactDownloadRangeResultSchema,
  },
  [ArtifactTransferOperations.updateMetadata]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.updateMetadata],
    input: ArtifactUpdateMetadataSchema,
    output: ArtifactRecordResultSchema,
  },
  [ArtifactTransferOperations.remove]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.remove],
    input: ArtifactDeleteSchema,
    output: ArtifactRecordResultSchema,
  },
  [ArtifactTransferOperations.recover]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.recover],
    input: ArtifactRecoverSchema,
    output: ArtifactRecoveryResultSchema,
  },
  [ArtifactTransferOperations.s3Check]: {
    toolName: ArtifactTransferTools[ArtifactTransferOperations.s3Check],
    input: S3CheckInputSchema,
    output: S3CheckOutputSchema,
  },
} as const;
