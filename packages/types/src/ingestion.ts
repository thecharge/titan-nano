import {
  FormalOutcomes,
  IngestionLimits,
  IngestionOperations,
  IngestionStates,
  IngestionTools,
  Limits,
  MutantOutcomes,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const IngestionSourceSchema = z.strictObject({
  id: z.uuid(),
  origin: z.string().trim().min(1).max(Limits.title),
  sourceDigest: z.string().regex(Text.digestPattern),
  copiedFromId: z.uuid().nullable().default(null),
  excerpt: z.string().trim().min(1).max(Limits.instructions),
  retracted: z.boolean().default(false),
  eligible: z.boolean().default(true),
});
export type IngestionSource = z.infer<typeof IngestionSourceSchema>;
export const IngestionMutantInputSchema = z.strictObject({
  id: z.string().trim().min(1).max(Limits.title),
  text: z.string().trim().min(1).max(Limits.instructions),
  contradictsClaim: z.boolean(),
  killed: z.boolean(),
});
export type IngestionMutantInput = z.infer<typeof IngestionMutantInputSchema>;
export const IngestionEvaluatorItemSchema = z.strictObject({
  pairId: z.string().trim().min(1).max(Limits.title),
  probability: z.number(),
});
export type IngestionEvaluatorItem = z.infer<typeof IngestionEvaluatorItemSchema>;
export const FormalOutcomeSchema = z.enum(FormalOutcomes);
export type FormalOutcomeValue = z.infer<typeof FormalOutcomeSchema>;
export const MutantOutcomeSchema = z.enum(MutantOutcomes);
export type MutantOutcomeValue = z.infer<typeof MutantOutcomeSchema>;
export const IngestionEvaluationSchema = z.strictObject({
  formalOutcome: FormalOutcomeSchema,
  evaluatorValid: z.boolean(),
  killedCount: z.int().nonnegative(),
  survivedCount: z.int().nonnegative(),
  equivalentCount: z.int().nonnegative(),
  excludedCount: z.int().nonnegative(),
  unresolvedCount: z.int().nonnegative(),
  unassessed: z.boolean(),
  outcomes: z.array(z.strictObject({ id: z.string(), outcome: MutantOutcomeSchema })),
  time: z.int().nonnegative(),
});
export type IngestionEvaluation = z.infer<typeof IngestionEvaluationSchema>;
export const IngestionCorroborationSchema = z.strictObject({
  independentGroups: z.int().nonnegative(),
  eligibleGroups: z.int().nonnegative(),
  hasContradiction: z.boolean(),
  time: z.int().nonnegative(),
});
export type IngestionCorroboration = z.infer<typeof IngestionCorroborationSchema>;
export const IngestionRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  claim: z.string().trim().min(1).max(Limits.instructions),
  extractorVersion: z.string().trim().min(1).max(Limits.title),
  policyRevision: z.int().positive(),
  sources: z.array(IngestionSourceSchema).min(1).max(IngestionLimits.sources),
  coveragePassed: z.boolean(),
  omittedFacts: z.array(z.string().max(Limits.title)).max(IngestionLimits.sources),
  evaluation: IngestionEvaluationSchema.nullable(),
  corroboration: IngestionCorroborationSchema.nullable(),
  state: z.enum(IngestionStates),
});
export type IngestionRecord = z.infer<typeof IngestionRecordSchema>;
export const IngestionSubmitSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  claim: z.string().trim().min(1).max(Limits.instructions),
  extractorVersion: z.string().trim().min(1).max(Limits.title),
  policyRevision: z.int().positive().default(1),
  sources: z.array(IngestionSourceSchema).min(1).max(IngestionLimits.sources),
});
export const IngestionEvaluateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  formula: z.string().trim().min(1).max(Limits.instructions).nullable().default(null),
  mutants: z.array(IngestionMutantInputSchema).max(IngestionLimits.mutants).default([]),
  expectedBatchSize: z.int().nonnegative().max(IngestionLimits.predictions).default(0),
  evaluatorBatch: z
    .array(IngestionEvaluatorItemSchema)
    .max(IngestionLimits.predictions)
    .default([]),
});
export const IngestionCorroborateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  additionalSources: z.array(IngestionSourceSchema).max(IngestionLimits.sources).default([]),
  contradictingReview: z.boolean().default(false),
});
export const IngestionPublishSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  currentPolicyRevision: z.int().positive(),
});
export const IngestionRetractSchema = z.strictObject({
  sourceId: z.uuid(),
  requestKey: z.string().min(1).max(Limits.requestKey),
});
export const IngestionReadSchema = z.strictObject({ id: z.uuid() });
export const IngestionListSchema = z.strictObject({
  trustedOnly: z.boolean().default(false),
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const IngestionResultSchema = z.strictObject({ result: IngestionRecordSchema });
export const IngestionListResultSchema = z.strictObject({
  result: z.array(IngestionRecordSchema).max(Limits.page),
});
export const IngestionRowsSchema = z.array(z.strictObject({ record: IngestionRecordSchema }));
export const IngestionReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);
export const IngestionRetractResultSchema = z.strictObject({
  result: z.strictObject({
    sourceId: z.uuid(),
    affectedIds: z.array(z.uuid()).max(Limits.page),
  }),
});
export const IngestionOperationSchemas = {
  [IngestionOperations.submit]: {
    toolName: IngestionTools[IngestionOperations.submit],
    input: IngestionSubmitSchema,
    output: IngestionResultSchema,
  },
  [IngestionOperations.evaluate]: {
    toolName: IngestionTools[IngestionOperations.evaluate],
    input: IngestionEvaluateSchema,
    output: IngestionResultSchema,
  },
  [IngestionOperations.corroborate]: {
    toolName: IngestionTools[IngestionOperations.corroborate],
    input: IngestionCorroborateSchema,
    output: IngestionResultSchema,
  },
  [IngestionOperations.publish]: {
    toolName: IngestionTools[IngestionOperations.publish],
    input: IngestionPublishSchema,
    output: IngestionResultSchema,
  },
  [IngestionOperations.retract]: {
    toolName: IngestionTools[IngestionOperations.retract],
    input: IngestionRetractSchema,
    output: IngestionRetractResultSchema,
  },
  [IngestionOperations.read]: {
    toolName: IngestionTools[IngestionOperations.read],
    input: IngestionReadSchema,
    output: IngestionResultSchema,
  },
  [IngestionOperations.list]: {
    toolName: IngestionTools[IngestionOperations.list],
    input: IngestionListSchema,
    output: IngestionListResultSchema,
  },
} as const;
