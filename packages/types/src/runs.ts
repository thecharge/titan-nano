import {
  ActiveRunStates,
  ArbitrationDecisions,
  ChallengeVerdicts,
  ClosedRunStates,
  HelperRequestStates,
  Limits,
  PublicationState,
  RunLimits,
  RunState,
  StepState,
  Text,
} from "@titan/constants";
import { z } from "zod";
import { CatalogRecordSchema, PinnedReferenceSchema } from "./catalog.ts";
import { ReadEventsSchema } from "./events.ts";
import type { PeopleEventsSchema } from "./people.ts";
import type { ProjectEventsSchema } from "./projects.ts";
export const RunReadSchema = z.strictObject({ id: z.uuid() });
export const RunListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  state: z.enum(RunState).nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const RunStartSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  workflow: PinnedReferenceSchema,
  participants: z.array(z.uuid()).max(RunLimits.participants).default([]),
  brief: z.string().trim().min(1).max(Limits.instructions),
  requireChallenge: z.boolean().optional(),
});
export const RunChangeSchema = RunReadSchema.extend({
  requestKey: z.string().min(1).max(Limits.requestKey),
  expectedRevision: z.int().positive(),
});
export const RunStopSchema = RunReadSchema.extend({
  requestKey: RunChangeSchema.shape.requestKey,
});
export const RunExecuteChainSchema = RunReadSchema.extend({
  requestKey: RunChangeSchema.shape.requestKey,
});
export const RunStoppedSchema = z.strictObject({
  id: z.uuid(),
  revision: z.int().positive(),
  state: z.literal(RunState.cancelled),
});
export const RunStoppedResultSchema = z.strictObject({ result: RunStoppedSchema });
export const RunClaimSchema = RunChangeSchema.extend({
  step: z.string().min(1).max(Limits.title),
  sessionId: z.uuid(),
  harness: z.string().trim().min(1).max(Limits.title),
  leaseSeconds: z
    .int()
    .positive()
    .max(RunLimits.maximumLeaseSeconds)
    .default(RunLimits.leaseSeconds),
});
export const RunOwnerSchema = RunChangeSchema.extend({
  step: z.string().min(1).max(Limits.title),
  sessionId: z.uuid(),
  token: z.uuid(),
});
export type RunOwner = z.infer<typeof RunOwnerSchema>;
export const RunRenewSchema = RunOwnerSchema.extend({
  leaseSeconds: RunClaimSchema.shape.leaseSeconds,
});
export const RunFinishSchema = RunOwnerSchema.extend({
  success: z.boolean(),
  output: z.string().trim().min(1).max(RunLimits.output),
});
export const RunChallengeSchema = RunChangeSchema.extend({
  step: z.string().min(1).max(Limits.title),
  candidateDigest: z.string().regex(Text.digestPattern),
  verdict: z.enum(ChallengeVerdicts),
  persona: PinnedReferenceSchema.nullable().default(null),
  command: z.string().trim().min(1).max(RunLimits.command),
  evidence: z.string().trim().min(1).max(RunLimits.output),
  counterexample: z.string().trim().min(1).max(RunLimits.output).nullable().default(null),
});
export type RunChallenge = z.infer<typeof RunChallengeSchema>;
export const RunArbitrateSchema = RunChangeSchema.extend({
  decision: z.enum(ArbitrationDecisions),
  step: z.string().min(1).max(Limits.title).nullable().default(null),
  reason: z.string().trim().min(1).max(RunLimits.output),
});
export type RunArbitrate = z.infer<typeof RunArbitrateSchema>;
export const RunRequestSchema = RunOwnerSchema.extend({
  responderId: z.uuid().nullable().default(null),
  question: z.string().trim().min(1).max(RunLimits.output),
  deadlineSeconds: z
    .int()
    .positive()
    .max(RunLimits.maximumRequestDeadlineSeconds)
    .default(RunLimits.requestDeadlineSeconds),
});
export type RunRequest = z.infer<typeof RunRequestSchema>;
export const RunAnswerSchema = RunChangeSchema.extend({
  step: z.string().min(1).max(Limits.title),
  requestId: z.uuid(),
  answer: z.string().trim().min(1).max(RunLimits.output),
});
export type RunAnswer = z.infer<typeof RunAnswerSchema>;
export const RunChallengeRecordSchema = z.strictObject({
  id: z.uuid(),
  candidateDigest: z.string().regex(Text.digestPattern),
  verdict: z.enum(ChallengeVerdicts),
  actorId: z.uuid(),
  persona: PinnedReferenceSchema.nullable(),
  command: z.string().min(1).max(RunLimits.command),
  evidence: z.string().min(1).max(RunLimits.output),
  counterexample: z.string().min(1).max(RunLimits.output).nullable(),
  time: z.int().nonnegative(),
  round: z.int().positive().max(RunLimits.challenges),
});
export type RunChallengeRecord = z.infer<typeof RunChallengeRecordSchema>;
export const RunArbitrationRecordSchema = z.strictObject({
  id: z.uuid(),
  step: z.string().nullable(),
  candidateDigest: z.string().regex(Text.digestPattern).nullable(),
  decision: z.enum(ArbitrationDecisions),
  actorId: z.uuid(),
  reason: z.string().min(1).max(RunLimits.output),
  time: z.int().nonnegative(),
});
export type RunArbitrationRecord = z.infer<typeof RunArbitrationRecordSchema>;
export const RunHelperRequestSchema = z.strictObject({
  id: z.uuid(),
  originActorId: z.uuid(),
  responderId: z.uuid(),
  question: z.string().min(1).max(RunLimits.output),
  deadline: z.int().nonnegative(),
  status: z.enum(HelperRequestStates),
  answer: z.string().min(1).max(RunLimits.output).nullable(),
  answeredBy: z.uuid().nullable(),
  answeredAt: z.int().nonnegative().nullable(),
});
export type RunHelperRequest = z.infer<typeof RunHelperRequestSchema>;
export const DeliveryPacketSchema = z.strictObject({
  acceptedAt: z.int().nonnegative(),
  acceptedBy: z.uuid(),
  workflowId: z.uuid(),
  workflowRevision: z.int().positive(),
  candidateDigests: z.record(z.string(), z.string().regex(Text.digestPattern)),
  challengeCount: z.int().nonnegative(),
  arbitrationCount: z.int().positive(),
  publicationState: z.literal(PublicationState.pendingAuthority),
});
export type DeliveryPacket = z.infer<typeof DeliveryPacketSchema>;
export const ChallengerAdmissionSchema = z.strictObject({
  callerId: z.uuid(),
  builderId: z.uuid().nullable(),
  builders: z.array(z.uuid()).max(RunLimits.participants),
  builderPersonaId: z.uuid().nullable(),
  challengerPersona: PinnedReferenceSchema.nullable(),
  requiredChallengers: z.array(PinnedReferenceSchema).max(Limits.references),
});
export type ChallengerAdmission = z.infer<typeof ChallengerAdmissionSchema>;
export const ArbitrationCheckSchema = z.strictObject({
  candidateDigest: z.string().regex(Text.digestPattern).nullable(),
  builderId: z.uuid().nullable(),
  builders: z.array(z.uuid()).max(RunLimits.participants),
  requiredChallengers: z.array(PinnedReferenceSchema).max(Limits.references),
  challenges: z.array(RunChallengeRecordSchema).max(RunLimits.challenges),
});
export type ArbitrationCheck = z.infer<typeof ArbitrationCheckSchema>;
export const RunStepSchema = z.strictObject({
  key: z.string(),
  after: z.array(z.string()).max(RunLimits.steps),
  skill: CatalogRecordSchema,
  persona: CatalogRecordSchema.nullable(),
  state: z.enum(StepState),
  attempts: z.int().nonnegative().max(RunLimits.attempts),
  actorId: z.uuid().nullable(),
  sessionId: z.uuid().nullable(),
  harness: z.string().nullable(),
  token: z.uuid().nullable(),
  expiresAt: z.int().nonnegative().nullable(),
  output: z.string().max(RunLimits.output).nullable(),
  requireChallenge: z.boolean().optional(),
  challengers: z.array(CatalogRecordSchema).max(Limits.references).optional(),
  builders: z.array(z.uuid()).max(RunLimits.participants).optional(),
  candidateDigest: z.string().regex(Text.digestPattern).nullable().optional(),
  challenges: z.array(RunChallengeRecordSchema).max(RunLimits.challenges).optional(),
  requests: z.array(RunHelperRequestSchema).max(RunLimits.requests).optional(),
});
const RunRecordFieldsSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  projectId: z.uuid().nullable().optional(),
  revision: z.int().positive(),
  workflow: CatalogRecordSchema,
  inputs: z.array(CatalogRecordSchema).max(RunLimits.inputs),
  participants: z.array(z.uuid()).max(RunLimits.participants),
  brief: z.string(),
  state: z.enum(RunState),
  steps: z.array(RunStepSchema).max(RunLimits.steps),
  requireChallenge: z.boolean().optional(),
  arbitrations: z.array(RunArbitrationRecordSchema).max(RunLimits.arbitrations).optional(),
  deliveryPacket: DeliveryPacketSchema.nullable().optional(),
  history: z
    .array(
      z.strictObject({
        revision: z.int().positive(),
        actorId: z.uuid(),
        action: z.string(),
        step: z.string().nullable(),
        time: z.int().nonnegative(),
        output: z.string().max(RunLimits.output).nullable(),
        sessionId: z.uuid().nullable(),
        attempt: z.int().nonnegative().max(RunLimits.attempts),
      }),
    )
    .max(RunLimits.events + RunLimits.finalEvents),
});
export const RunRecordSchema = z.union([
  RunRecordFieldsSchema.extend({
    state: z.enum(ActiveRunStates),
    history: RunRecordFieldsSchema.shape.history.max(RunLimits.events),
  }),
  RunRecordFieldsSchema.extend({ state: z.enum(ClosedRunStates) }),
]);
export const RunResultSchema = z.strictObject({ result: RunRecordSchema });
export const RunListResultSchema = z.strictObject({
  result: z.array(RunRecordSchema).max(Limits.page),
});
export const RunRowsSchema = z.array(z.strictObject({ record: RunRecordSchema }));
export const RunReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: RunRecordSchema }),
);
export const RunCapacitySchema = z.array(z.strictObject({ count: z.int().nonnegative() }));
export type RunRecord = z.infer<typeof RunRecordSchema>;
export type RunStep = z.infer<typeof RunStepSchema>;
export type RunChange = z.infer<typeof RunChangeSchema>;

export const RunEventsSchema = ReadEventsSchema.extend({ id: z.uuid() });
export type EventStreamInput =
  | z.input<typeof ReadEventsSchema>
  | z.input<typeof RunEventsSchema>
  | z.input<typeof PeopleEventsSchema>
  | z.input<typeof ProjectEventsSchema>;
