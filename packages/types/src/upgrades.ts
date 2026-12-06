import {
  FeedStatuses,
  Limits,
  Text,
  UpgradeLimits,
  UpgradeOperations,
  UpgradePhases,
  UpgradeTools,
} from "@titan/constants";
import { z } from "zod";

export const ReleaseCandidateSchema = z.strictObject({
  version: z.string().trim().min(1).max(Limits.title),
  digest: z.string().regex(Text.digestPattern),
  architecture: z.string().trim().min(1).max(Limits.title),
  minSchemaVersion: z.int().positive(),
  releaseNotes: z.string().trim().min(1).max(Limits.instructions),
  signatureValid: z.boolean(),
});
export type ReleaseCandidate = z.infer<typeof ReleaseCandidateSchema>;

export const UpgradeJournalEntrySchema = z.strictObject({
  id: z.uuid(),
  version: z.string().trim().min(1).max(Limits.title),
  phase: z.enum(UpgradePhases),
  actorId: z.uuid(),
  reason: z.string().trim().min(1).max(Limits.instructions),
  time: z.int().nonnegative(),
});
export type UpgradeJournalEntry = z.infer<typeof UpgradeJournalEntrySchema>;

export const UpgradeStateRecordSchema = z.strictObject({
  workspaceId: z.uuid(),
  revision: z.int().positive(),
  currentVersion: z.string().trim().min(1).max(Limits.title),
  autoUpgrade: z.boolean(),
  feedStatus: z.enum(FeedStatuses),
  available: ReleaseCandidateSchema.nullable(),
  activePhase: z.enum(UpgradePhases),
  backupTaken: z.boolean(),
  journal: z.array(UpgradeJournalEntrySchema).max(UpgradeLimits.maxJournal),
});
export type UpgradeStateRecord = z.infer<typeof UpgradeStateRecordSchema>;

export const UpgradeCheckSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  feedReachable: z.boolean(),
  candidate: ReleaseCandidateSchema.nullable().default(null),
  expectedDigest: z.string().regex(Text.digestPattern).nullable().default(null),
});

export const UpgradePolicySchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  expectedRevision: z.int().positive(),
  autoUpgrade: z.boolean(),
});

export const UpgradeRunSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  expectedRevision: z.int().positive(),
  nextPhase: z.enum(UpgradePhases),
  reason: z.string().trim().min(1).max(Limits.instructions),
  triggeredByAutomation: z.boolean().default(false),
  requestsHostDockerSocket: z.boolean().default(false),
  arbitraryCommand: z.string().trim().max(Limits.title).nullable().default(null),
});

export const UpgradeReadSchema = z.strictObject({});
export const UpgradeResultSchema = z.strictObject({ result: UpgradeStateRecordSchema });
export const UpgradeRowsSchema = z.array(z.strictObject({ record: UpgradeStateRecordSchema }));
export const UpgradeReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const UpgradeOperationSchemas = {
  [UpgradeOperations.check]: {
    toolName: UpgradeTools[UpgradeOperations.check],
    input: UpgradeCheckSchema,
    output: UpgradeResultSchema,
  },
  [UpgradeOperations.policy]: {
    toolName: UpgradeTools[UpgradeOperations.policy],
    input: UpgradePolicySchema,
    output: UpgradeResultSchema,
  },
  [UpgradeOperations.run]: {
    toolName: UpgradeTools[UpgradeOperations.run],
    input: UpgradeRunSchema,
    output: UpgradeResultSchema,
  },
  [UpgradeOperations.read]: {
    toolName: UpgradeTools[UpgradeOperations.read],
    input: UpgradeReadSchema,
    output: UpgradeResultSchema,
  },
} as const;
