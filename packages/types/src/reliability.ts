import {
  CauseDomains,
  CauseStopReasons,
  DeadLetterStates,
  FormalVerdicts,
  Limits,
  MergePlanStatuses,
  ReliabilityLimits,
  ReliabilityOperations,
  ReliabilityTools,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const FormalSolveInputSchema = z.strictObject({
  baseClauses: z
    .array(z.array(z.string().trim().min(1).max(Limits.title)).min(1).max(16))
    .min(1)
    .max(64),
  candidateClauses: z
    .array(z.array(z.string().trim().min(1).max(Limits.title)).min(1).max(16))
    .min(1)
    .max(64),
  maxClauses: z.int().positive().max(64).default(ReliabilityLimits.maxClauses),
  maxVariables: z.int().positive().max(16).default(ReliabilityLimits.maxVariables),
  timeoutMs: z
    .int()
    .positive()
    .max(ReliabilityLimits.maxTimeoutMs)
    .default(ReliabilityLimits.defaultTimeoutMs),
  simulateSpinMs: z.int().nonnegative().max(ReliabilityLimits.maxTimeoutMs).default(0),
});
export type FormalSolveInput = z.infer<typeof FormalSolveInputSchema>;

export const FormalSolveResultSchema = z.strictObject({
  verdict: z.enum(FormalVerdicts),
  variables: z.int().nonnegative(),
  clauses: z.int().nonnegative(),
  isolatedProcess: z.boolean(),
  durationMs: z.int().nonnegative(),
});
export type FormalSolveResult = z.infer<typeof FormalSolveResultSchema>;

export const ScopedContentRecordSchema = z.strictObject({
  workspaceId: z.uuid(),
  scopeKey: z.string().trim().min(1).max(Limits.title),
  contentDigest: z.string().regex(Text.digestPattern),
  itemId: z.uuid(),
  title: z.string().trim().min(1).max(Limits.title),
  deduplicated: z.boolean(),
});
export type ScopedContentRecord = z.infer<typeof ScopedContentRecordSchema>;

export const ScopedContentRegisterSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  scopeKey: z.string().trim().min(1).max(Limits.title),
  contentDigest: z.string().regex(Text.digestPattern),
  title: z.string().trim().min(1).max(Limits.title),
});

export const MergePlanRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  scopeKey: z.string().trim().min(1).max(Limits.title),
  sourceItemId: z.uuid(),
  targetItemId: z.uuid(),
  retainedLinks: z.array(z.string().trim().min(1).max(Limits.title)).max(32),
  rationale: z.string().trim().min(1).max(Limits.instructions),
  status: z.enum(MergePlanStatuses),
  undoSnapshot: z.string().trim().min(1).max(Limits.instructions),
});
export type MergePlanRecord = z.infer<typeof MergePlanRecordSchema>;

export const MergePlanCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  scopeKey: z.string().trim().min(1).max(Limits.title),
  sourceItemId: z.uuid(),
  targetItemId: z.uuid(),
  retainedLinks: z.array(z.string().trim().min(1).max(Limits.title)).max(32).default([]),
  rationale: z.string().trim().min(1).max(Limits.instructions),
  undoSnapshot: z.string().trim().min(1).max(Limits.instructions),
});

export const MergePlanTransitionSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  planId: z.uuid(),
  expectedRevision: z.int().positive(),
});

export const DeadLetterJobRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  effectKey: z.string().trim().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  requiredGrants: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ReliabilityLimits.maxGrants),
  maxAttempts: z.int().positive().max(ReliabilityLimits.maxAttempts),
  attempts: z.int().positive(),
  state: z.enum(DeadLetterStates),
  lastError: z.string().trim().min(1).max(Limits.instructions).nullable(),
  history: z.array(z.string().trim().min(1).max(Limits.instructions)).max(64),
});
export type DeadLetterJobRecord = z.infer<typeof DeadLetterJobRecordSchema>;

export const DeadLetterRecordSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  jobId: z.uuid().nullable().default(null),
  effectKey: z.string().trim().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  requiredGrants: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ReliabilityLimits.maxGrants)
    .default([]),
  maxAttempts: z.int().positive().max(ReliabilityLimits.maxAttempts).default(3),
  errorMessage: z.string().trim().min(1).max(Limits.instructions),
});

export const DeadLetterReplaySchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  jobId: z.uuid(),
  expectedRevision: z.int().positive(),
  callerGrants: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ReliabilityLimits.maxGrants)
    .default([]),
  succeed: z.boolean().default(true),
});

export const DeadLetterListSchema = z.strictObject({
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const CauseChainRecordSchema = z.strictObject({
  chainId: z.uuid(),
  workspaceId: z.uuid(),
  nodes: z.array(z.string().trim().min(1).max(Limits.title)).max(ReliabilityLimits.maxChainSteps),
  domains: z.array(z.enum(CauseDomains)).max(ReliabilityLimits.maxChainSteps),
  startedAtMs: z.int().nonnegative(),
  steps: z.int().nonnegative(),
});
export type CauseChainRecord = z.infer<typeof CauseChainRecordSchema>;

export const CauseCheckInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  chainId: z.uuid(),
  domain: z.enum(CauseDomains),
  serverId: z.string().trim().min(1).max(Limits.title),
  targetKey: z.string().trim().min(1).max(Limits.title),
  maxDepth: z.int().positive().max(64).default(ReliabilityLimits.defaultMaxDepth),
  maxSteps: z.int().positive().max(128).default(ReliabilityLimits.defaultMaxSteps),
  maxRepeats: z.int().positive().max(32).default(ReliabilityLimits.defaultMaxRepeats),
  maxElapsedMs: z.int().positive().default(ReliabilityLimits.defaultMaxElapsedMs),
  nowMs: z.int().nonnegative().nullable().default(null),
  emulate: z.boolean().default(false),
});
export type CauseCheckInput = z.infer<typeof CauseCheckInputSchema>;

export const CauseCheckResultSchema = z.strictObject({
  chainId: z.uuid(),
  admitted: z.boolean(),
  reason: z.enum(CauseStopReasons),
  depth: z.int().nonnegative(),
  steps: z.int().nonnegative(),
  repeats: z.int().nonnegative(),
  emulated: z.boolean(),
});
export type CauseCheckResult = z.infer<typeof CauseCheckResultSchema>;

export const FormalSolveOutputSchema = z.strictObject({ result: FormalSolveResultSchema });
export const ScopedContentOutputSchema = z.strictObject({ result: ScopedContentRecordSchema });
export const MergePlanOutputSchema = z.strictObject({ result: MergePlanRecordSchema });
export const DeadLetterJobOutputSchema = z.strictObject({ result: DeadLetterJobRecordSchema });
export const DeadLetterListOutputSchema = z.strictObject({
  result: z.array(DeadLetterJobRecordSchema),
});
export const CauseCheckOutputSchema = z.strictObject({ result: CauseCheckResultSchema });

export const ScopedContentRowsSchema = z.array(
  z.strictObject({ record: ScopedContentRecordSchema }),
);
export const MergePlanRowsSchema = z.array(z.strictObject({ record: MergePlanRecordSchema }));
export const DeadLetterRowsSchema = z.array(z.strictObject({ record: DeadLetterJobRecordSchema }));
export const CauseChainRowsSchema = z.array(z.strictObject({ record: CauseChainRecordSchema }));
export const ReliabilityReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);
export const SolverStdoutSchema = z.strictObject({
  verdict: z.enum(FormalVerdicts),
  variables: z.int().nonnegative(),
});

export const ReliabilityOperationSchemas = {
  [ReliabilityOperations.solveFormal]: {
    toolName: ReliabilityTools[ReliabilityOperations.solveFormal],
    input: FormalSolveInputSchema,
    output: FormalSolveOutputSchema,
  },
  [ReliabilityOperations.registerContent]: {
    toolName: ReliabilityTools[ReliabilityOperations.registerContent],
    input: ScopedContentRegisterSchema,
    output: ScopedContentOutputSchema,
  },
  [ReliabilityOperations.mergePlan]: {
    toolName: ReliabilityTools[ReliabilityOperations.mergePlan],
    input: MergePlanCreateSchema,
    output: MergePlanOutputSchema,
  },
  [ReliabilityOperations.mergeApply]: {
    toolName: ReliabilityTools[ReliabilityOperations.mergeApply],
    input: MergePlanTransitionSchema,
    output: MergePlanOutputSchema,
  },
  [ReliabilityOperations.mergeUndo]: {
    toolName: ReliabilityTools[ReliabilityOperations.mergeUndo],
    input: MergePlanTransitionSchema,
    output: MergePlanOutputSchema,
  },
  [ReliabilityOperations.jobRecord]: {
    toolName: ReliabilityTools[ReliabilityOperations.jobRecord],
    input: DeadLetterRecordSchema,
    output: DeadLetterJobOutputSchema,
  },
  [ReliabilityOperations.jobReplay]: {
    toolName: ReliabilityTools[ReliabilityOperations.jobReplay],
    input: DeadLetterReplaySchema,
    output: DeadLetterJobOutputSchema,
  },
  [ReliabilityOperations.jobsList]: {
    toolName: ReliabilityTools[ReliabilityOperations.jobsList],
    input: DeadLetterListSchema,
    output: DeadLetterListOutputSchema,
  },
  [ReliabilityOperations.causeCheck]: {
    toolName: ReliabilityTools[ReliabilityOperations.causeCheck],
    input: CauseCheckInputSchema,
    output: CauseCheckOutputSchema,
  },
} as const;
