import {
  DemandLimits,
  DemandOperations,
  DemandStates,
  DemandTools,
  Limits,
  ReleaseStages,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const PlannedTurnSchema = z.strictObject({
  key: z.string().regex(Text.keyPattern),
  personaDuty: z.string().trim().min(1).max(Limits.title),
  after: z.array(z.string().regex(Text.keyPattern)).max(DemandLimits.maxTurns).default([]),
  evidenceGates: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(DemandLimits.maxChecks)
    .default([]),
  budgetCost: z.int().nonnegative().default(1),
  dispatched: z.boolean().default(false),
  completed: z.boolean().default(false),
});
export type PlannedTurn = z.infer<typeof PlannedTurnSchema>;

export const DemandPacketSchema = z.strictObject({
  candidateDigest: z.string().regex(Text.digestPattern),
  passedChecks: z.array(z.string().trim().min(1).max(Limits.title)).max(DemandLimits.maxChecks),
  challengerActorId: z.uuid(),
  builderActorId: z.uuid(),
  evidenceLinks: z.array(z.string().trim().min(1).max(Limits.title)).max(DemandLimits.maxChecks),
  acceptanceStage: z.enum(ReleaseStages),
  publicationStage: z.enum(ReleaseStages),
  deployedStage: z.enum(ReleaseStages),
});
export type DemandPacket = z.infer<typeof DemandPacketSchema>;

export const DemandRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  goal: z.string().trim().min(1).max(Limits.instructions),
  state: z.enum(DemandStates),
  budgetLimit: z.int().nonnegative(),
  budgetSpent: z.int().nonnegative(),
  participants: z.array(z.uuid()).max(DemandLimits.maxParticipants),
  turns: z.array(PlannedTurnSchema).min(1).max(DemandLimits.maxTurns),
  packet: DemandPacketSchema.nullable(),
});
export type DemandRecord = z.infer<typeof DemandRecordSchema>;

export const DemandCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  goal: z.string().trim().min(1).max(Limits.instructions),
  budgetLimit: z.int().nonnegative().default(100),
  participants: z.array(z.uuid()).max(DemandLimits.maxParticipants).default([]),
  turns: z
    .array(
      z.strictObject({
        key: z.string().regex(Text.keyPattern),
        personaDuty: z.string().trim().min(1).max(Limits.title),
        after: z.array(z.string().regex(Text.keyPattern)).max(DemandLimits.maxTurns).default([]),
        evidenceGates: z
          .array(z.string().trim().min(1).max(Limits.title))
          .max(DemandLimits.maxChecks)
          .default([]),
        budgetCost: z.int().nonnegative().default(1),
      }),
    )
    .min(1)
    .max(DemandLimits.maxTurns),
});

export const DemandDispatchSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  turnKey: z.string().regex(Text.keyPattern),
  markComplete: z.boolean().default(false),
});

export const DemandPacketInputSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  candidateDigest: z.string().regex(Text.digestPattern),
  passedChecks: z.array(z.string().trim().min(1).max(Limits.title)).max(DemandLimits.maxChecks),
  challengerActorId: z.uuid(),
  builderActorId: z.uuid(),
  evidenceLinks: z.array(z.string().trim().min(1).max(Limits.title)).max(DemandLimits.maxChecks),
});

export const DemandReleaseSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  stage: z.enum(ReleaseStages),
  releaseAuthorityGranted: z.boolean(),
});

export const DemandReadSchema = z.strictObject({ id: z.uuid() });
export const DemandListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const DemandResultSchema = z.strictObject({ result: DemandRecordSchema });
export const DemandListResultSchema = z.strictObject({ result: z.array(DemandRecordSchema) });
export const DemandRowsSchema = z.array(z.strictObject({ record: DemandRecordSchema }));
export const DemandReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const DemandOperationSchemas = {
  [DemandOperations.create]: {
    toolName: DemandTools[DemandOperations.create],
    input: DemandCreateSchema,
    output: DemandResultSchema,
  },
  [DemandOperations.dispatch]: {
    toolName: DemandTools[DemandOperations.dispatch],
    input: DemandDispatchSchema,
    output: DemandResultSchema,
  },
  [DemandOperations.packet]: {
    toolName: DemandTools[DemandOperations.packet],
    input: DemandPacketInputSchema,
    output: DemandResultSchema,
  },
  [DemandOperations.release]: {
    toolName: DemandTools[DemandOperations.release],
    input: DemandReleaseSchema,
    output: DemandResultSchema,
  },
  [DemandOperations.read]: {
    toolName: DemandTools[DemandOperations.read],
    input: DemandReadSchema,
    output: DemandResultSchema,
  },
  [DemandOperations.list]: {
    toolName: DemandTools[DemandOperations.list],
    input: DemandListSchema,
    output: DemandListResultSchema,
  },
} as const;
