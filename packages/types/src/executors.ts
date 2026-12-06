import {
  ExecutorBackends,
  ExecutorJobStates,
  ExecutorLimits,
  ExecutorOperations,
  ExecutorStatus,
  ExecutorStatuses,
  ExecutorTools,
  Limits,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const ExecutorRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  name: z.string().trim().min(1).max(Limits.title),
  backend: z.enum(ExecutorBackends),
  status: z.enum(ExecutorStatuses),
  capabilities: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExecutorLimits.maxCapabilities),
  grants: z.array(z.string().trim().min(1).max(Limits.title)).max(ExecutorLimits.maxGrants),
  lastHeartbeatAt: z.int().nonnegative(),
});
export type ExecutorRecord = z.infer<typeof ExecutorRecordSchema>;

export const ExecutorJobRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  targetExecutorId: z.uuid().nullable(),
  requiredCapabilities: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExecutorLimits.maxCapabilities),
  requiredGrants: z.array(z.string().trim().min(1).max(Limits.title)).max(ExecutorLimits.maxGrants),
  fileClaims: z.array(z.string().trim().min(1).max(Limits.title)).max(ExecutorLimits.maxFileClaims),
  dependencyDigest: z.string().regex(Text.digestPattern),
  budgetLimit: z.int().nonnegative(),
  state: z.enum(ExecutorJobStates),
  claimedByExecutorId: z.uuid().nullable(),
  leaseToken: z.uuid().nullable(),
  leaseExpiresAt: z.int().nonnegative().nullable(),
  candidateDigest: z.string().regex(Text.digestPattern).nullable(),
  checkpoint: z.string().trim().min(1).max(Limits.instructions).nullable(),
  commandEvidence: z
    .array(z.string().trim().min(1).max(Limits.instructions))
    .max(ExecutorLimits.maxEvidence),
  reviewValid: z.boolean(),
});
export type ExecutorJobRecord = z.infer<typeof ExecutorJobRecordSchema>;

export const ExecutorRegisterSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  executorId: z.uuid().nullable().default(null),
  name: z.string().trim().min(1).max(Limits.title),
  backend: z.enum(ExecutorBackends),
  status: z.enum(ExecutorStatuses).default(ExecutorStatus.online),
  capabilities: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExecutorLimits.maxCapabilities)
    .default([]),
  grants: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExecutorLimits.maxGrants)
    .default([]),
});

export const ExecutorEnqueueSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  targetExecutorId: z.uuid().nullable().default(null),
  requiredCapabilities: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExecutorLimits.maxCapabilities)
    .default([]),
  requiredGrants: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExecutorLimits.maxGrants)
    .default([]),
  fileClaims: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExecutorLimits.maxFileClaims)
    .default([]),
  dependencyDigest: z.string().regex(Text.digestPattern),
  budgetLimit: z.int().nonnegative().default(50),
});

export const ExecutorClaimSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  executorId: z.uuid(),
  jobId: z.uuid(),
  expectedRevision: z.int().positive(),
  leaseMs: z.int().positive().max(ExecutorLimits.maxLeaseMs).default(ExecutorLimits.defaultLeaseMs),
  nowMs: z.int().nonnegative().nullable().default(null),
});

export const ExecutorCheckpointSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  jobId: z.uuid(),
  expectedRevision: z.int().positive(),
  leaseToken: z.uuid(),
  checkpoint: z.string().trim().min(1).max(Limits.instructions),
  leaseMs: z.int().positive().max(ExecutorLimits.maxLeaseMs).default(ExecutorLimits.defaultLeaseMs),
  nowMs: z.int().nonnegative().nullable().default(null),
});

export const ExecutorCompleteSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  jobId: z.uuid(),
  expectedRevision: z.int().positive(),
  leaseToken: z.uuid(),
  candidateDigest: z.string().regex(Text.digestPattern),
  currentDependencyDigest: z.string().regex(Text.digestPattern),
  commandEvidence: z
    .array(z.string().trim().min(1).max(Limits.instructions))
    .max(ExecutorLimits.maxEvidence)
    .default([]),
  budgetUsed: z.int().nonnegative().default(1),
  nowMs: z.int().nonnegative().nullable().default(null),
});

export const ExecutorReconcileSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  executorId: z.uuid(),
  markOffline: z.boolean().default(false),
  nowMs: z.int().nonnegative().nullable().default(null),
});

export const ExecutorListSchema = z.strictObject({
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const ExecutorResultSchema = z.strictObject({ result: ExecutorRecordSchema });
export const ExecutorJobResultSchema = z.strictObject({ result: ExecutorJobRecordSchema });
export const ExecutorReconcileResultSchema = z.strictObject({
  result: z.strictObject({
    executor: ExecutorRecordSchema,
    uncertainJobIds: z.array(z.uuid()),
    requeuedJobIds: z.array(z.uuid()),
    availableQueuedJobIds: z.array(z.uuid()),
  }),
});
export const ExecutorListResultSchema = z.strictObject({
  result: z.strictObject({
    executors: z.array(ExecutorRecordSchema),
    jobs: z.array(ExecutorJobRecordSchema),
  }),
});
export const ExecutorRowsSchema = z.array(z.strictObject({ record: ExecutorRecordSchema }));
export const ExecutorJobRowsSchema = z.array(z.strictObject({ record: ExecutorJobRecordSchema }));
export const ExecutorReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const ExecutorOperationSchemas = {
  [ExecutorOperations.register]: {
    toolName: ExecutorTools[ExecutorOperations.register],
    input: ExecutorRegisterSchema,
    output: ExecutorResultSchema,
  },
  [ExecutorOperations.enqueue]: {
    toolName: ExecutorTools[ExecutorOperations.enqueue],
    input: ExecutorEnqueueSchema,
    output: ExecutorJobResultSchema,
  },
  [ExecutorOperations.claim]: {
    toolName: ExecutorTools[ExecutorOperations.claim],
    input: ExecutorClaimSchema,
    output: ExecutorJobResultSchema,
  },
  [ExecutorOperations.checkpoint]: {
    toolName: ExecutorTools[ExecutorOperations.checkpoint],
    input: ExecutorCheckpointSchema,
    output: ExecutorJobResultSchema,
  },
  [ExecutorOperations.complete]: {
    toolName: ExecutorTools[ExecutorOperations.complete],
    input: ExecutorCompleteSchema,
    output: ExecutorJobResultSchema,
  },
  [ExecutorOperations.reconcile]: {
    toolName: ExecutorTools[ExecutorOperations.reconcile],
    input: ExecutorReconcileSchema,
    output: ExecutorReconcileResultSchema,
  },
  [ExecutorOperations.list]: {
    toolName: ExecutorTools[ExecutorOperations.list],
    input: ExecutorListSchema,
    output: ExecutorListResultSchema,
  },
} as const;
