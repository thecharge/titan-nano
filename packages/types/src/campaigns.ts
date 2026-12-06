import {
  CampaignControlActions,
  CampaignLimits,
  CampaignOperations,
  CampaignStates,
  CampaignTools,
  Limits,
  PublicationState,
  ReservationActions,
  ReservationStates,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const CampaignApprovalSchema = z.strictObject({
  actorId: z.uuid(),
  briefRevision: z.int().positive(),
  time: z.int().nonnegative(),
});
export const CampaignReservationSchema = z.strictObject({
  id: z.uuid(),
  actorId: z.uuid(),
  amount: z.int().positive().max(CampaignLimits.budget),
  state: z.enum(ReservationStates),
  briefRevision: z.int().positive(),
  time: z.int().nonnegative(),
});
export const CampaignCheckSchema = z.strictObject({
  name: z.string().trim().min(1).max(Limits.title),
  passed: z.boolean(),
  evidence: z.string().trim().min(1).max(Limits.instructions),
});
export const CampaignDecisionSchema = z.strictObject({
  candidateDigest: z.string().regex(Text.digestPattern),
  challengerId: z.uuid(),
  authorId: z.uuid(),
  checks: z.array(CampaignCheckSchema).min(1).max(CampaignLimits.checks),
  reason: z.string().trim().min(1).max(Limits.instructions),
  decidedBy: z.uuid(),
  decidedAt: z.int().nonnegative(),
  briefRevision: z.int().positive(),
  publicationState: z.literal(PublicationState.pendingAuthority),
});
export const CampaignRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  briefRevision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  goal: z.string().trim().min(1).max(Limits.instructions),
  repository: z.string().trim().min(1).max(Limits.title),
  acceptanceRules: z
    .array(z.string().trim().min(1).max(Limits.title))
    .min(1)
    .max(CampaignLimits.rules),
  participants: z.array(z.uuid()).max(CampaignLimits.participants),
  budgetLimit: z.int().positive().max(CampaignLimits.budget),
  budgetReserved: z.int().nonnegative().max(CampaignLimits.budget),
  budgetSpent: z.int().nonnegative().max(CampaignLimits.budget),
  state: z.enum(CampaignStates),
  approvals: z.array(CampaignApprovalSchema).max(CampaignLimits.approvals),
  reservations: z.array(CampaignReservationSchema).max(CampaignLimits.reservations),
  decision: CampaignDecisionSchema.nullable(),
});
export type CampaignRecord = z.infer<typeof CampaignRecordSchema>;
export const CampaignCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  goal: z.string().trim().min(1).max(Limits.instructions),
  repository: z.string().trim().min(1).max(Limits.title),
  acceptanceRules: z
    .array(z.string().trim().min(1).max(Limits.title))
    .min(1)
    .max(CampaignLimits.rules),
  participants: z.array(z.uuid()).max(CampaignLimits.participants).default([]),
  budgetLimit: z.int().positive().max(CampaignLimits.budget),
});
export type CampaignCreate = z.infer<typeof CampaignCreateSchema>;
export const CampaignUpdateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  goal: z.string().trim().min(1).max(Limits.instructions),
  acceptanceRules: z
    .array(z.string().trim().min(1).max(Limits.title))
    .min(1)
    .max(CampaignLimits.rules),
  budgetLimit: z.int().positive().max(CampaignLimits.budget),
});
export type CampaignUpdate = z.infer<typeof CampaignUpdateSchema>;
export const CampaignApproveSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
});
export type CampaignApprove = z.infer<typeof CampaignApproveSchema>;
export const CampaignReserveSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  action: z.enum(ReservationActions),
  amount: z.int().positive().max(CampaignLimits.budget).optional(),
  reservationId: z.uuid().optional(),
});
export type CampaignReserve = z.infer<typeof CampaignReserveSchema>;
export const CampaignControlSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  action: z.enum(CampaignControlActions),
});
export type CampaignControl = z.infer<typeof CampaignControlSchema>;
export const CampaignDecideSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  candidateDigest: z.string().regex(Text.digestPattern),
  authorId: z.uuid(),
  challengerId: z.uuid(),
  checks: z.array(CampaignCheckSchema).min(1).max(CampaignLimits.checks),
  reason: z.string().trim().min(1).max(Limits.instructions),
});
export type CampaignDecide = z.infer<typeof CampaignDecideSchema>;
export const CampaignReadSchema = z.strictObject({ id: z.uuid() });
export const CampaignListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const CampaignResultSchema = z.strictObject({ result: CampaignRecordSchema });
export const CampaignListResultSchema = z.strictObject({
  result: z.array(CampaignRecordSchema).max(Limits.page),
});
export const CampaignRowsSchema = z.array(z.strictObject({ record: CampaignRecordSchema }));
export const CampaignReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: CampaignRecordSchema }),
);
export const CampaignOperationSchemas = {
  [CampaignOperations.create]: {
    toolName: CampaignTools[CampaignOperations.create],
    input: CampaignCreateSchema,
    output: CampaignResultSchema,
  },
  [CampaignOperations.update]: {
    toolName: CampaignTools[CampaignOperations.update],
    input: CampaignUpdateSchema,
    output: CampaignResultSchema,
  },
  [CampaignOperations.approve]: {
    toolName: CampaignTools[CampaignOperations.approve],
    input: CampaignApproveSchema,
    output: CampaignResultSchema,
  },
  [CampaignOperations.reserve]: {
    toolName: CampaignTools[CampaignOperations.reserve],
    input: CampaignReserveSchema,
    output: CampaignResultSchema,
  },
  [CampaignOperations.control]: {
    toolName: CampaignTools[CampaignOperations.control],
    input: CampaignControlSchema,
    output: CampaignResultSchema,
  },
  [CampaignOperations.decide]: {
    toolName: CampaignTools[CampaignOperations.decide],
    input: CampaignDecideSchema,
    output: CampaignResultSchema,
  },
  [CampaignOperations.read]: {
    toolName: CampaignTools[CampaignOperations.read],
    input: CampaignReadSchema,
    output: CampaignResultSchema,
  },
  [CampaignOperations.list]: {
    toolName: CampaignTools[CampaignOperations.list],
    input: CampaignListSchema,
    output: CampaignListResultSchema,
  },
} as const;
