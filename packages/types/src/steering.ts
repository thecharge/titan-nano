import {
  DirectiveKinds,
  DirectiveStates,
  Limits,
  SteeringLimits,
  SteeringOperations,
  SteeringTools,
} from "@titan/constants";
import { z } from "zod";

export const SteeringDirectiveSchema = z.strictObject({
  id: z.uuid(),
  kind: z.enum(DirectiveKinds),
  issuerId: z.uuid(),
  agreementRevision: z.int().positive(),
  reason: z.string().trim().min(1).max(Limits.instructions),
  nextSteps: z.array(z.string().trim().min(1).max(Limits.title)).max(SteeringLimits.steps),
  state: z.enum(DirectiveStates),
  uncertainEffect: z.boolean(),
  acknowledgedBy: z.uuid().nullable(),
  appliedAt: z.int().nonnegative().nullable(),
  time: z.int().nonnegative(),
});
export type SteeringDirective = z.infer<typeof SteeringDirectiveSchema>;
export const SteeringRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  agreementRevision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  objective: z.string().trim().min(1).max(Limits.instructions),
  participants: z.array(z.uuid()).max(SteeringLimits.participants),
  planSteps: z.array(z.string().trim().min(1).max(Limits.title)).max(SteeringLimits.steps),
  activeAttemptRevision: z.int().positive(),
  approvalsStale: z.boolean(),
  uncertainEffects: z.boolean(),
  directives: z.array(SteeringDirectiveSchema).max(SteeringLimits.directives),
});
export type SteeringRecord = z.infer<typeof SteeringRecordSchema>;
export const SteeringOpenSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  objective: z.string().trim().min(1).max(Limits.instructions),
  participants: z.array(z.uuid()).max(SteeringLimits.participants).default([]),
  planSteps: z.array(z.string().trim().min(1).max(Limits.title)).min(1).max(SteeringLimits.steps),
});
export const SteeringDirectSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  kind: z.enum(DirectiveKinds),
  reason: z.string().trim().min(1).max(Limits.instructions),
  revisedObjective: z.string().trim().min(1).max(Limits.instructions).nullable().default(null),
  nextSteps: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(SteeringLimits.steps)
    .default([]),
  executorDisconnected: z.boolean().default(false),
  externalEffectUncertain: z.boolean().default(false),
});
export const SteeringAckSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  directiveId: z.uuid(),
  attemptRevision: z.int().positive(),
  apply: z.boolean().default(true),
});
export const SteeringInspectSchema = z.strictObject({ id: z.uuid() });
export const SteeringListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const SteeringResultSchema = z.strictObject({ result: SteeringRecordSchema });
export const SteeringListResultSchema = z.strictObject({
  result: z.array(SteeringRecordSchema).max(Limits.page),
});
export const SteeringRowsSchema = z.array(z.strictObject({ record: SteeringRecordSchema }));
export const SteeringReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: SteeringRecordSchema }),
);
export const SteeringOperationSchemas = {
  [SteeringOperations.open]: {
    toolName: SteeringTools[SteeringOperations.open],
    input: SteeringOpenSchema,
    output: SteeringResultSchema,
  },
  [SteeringOperations.direct]: {
    toolName: SteeringTools[SteeringOperations.direct],
    input: SteeringDirectSchema,
    output: SteeringResultSchema,
  },
  [SteeringOperations.ack]: {
    toolName: SteeringTools[SteeringOperations.ack],
    input: SteeringAckSchema,
    output: SteeringResultSchema,
  },
  [SteeringOperations.inspect]: {
    toolName: SteeringTools[SteeringOperations.inspect],
    input: SteeringInspectSchema,
    output: SteeringResultSchema,
  },
  [SteeringOperations.list]: {
    toolName: SteeringTools[SteeringOperations.list],
    input: SteeringListSchema,
    output: SteeringListResultSchema,
  },
} as const;
