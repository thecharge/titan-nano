import {
  BacklogStates,
  IncidentStates,
  Limits,
  PublicationState,
  SpecLimits,
  SpecOperations,
  SpecStates,
  SpecTools,
  SpecTransitionActions,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const SpecRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  summary: z.string().trim().min(1).max(Limits.instructions),
  acceptanceCriteria: z
    .array(z.string().trim().min(1).max(Limits.title))
    .min(1)
    .max(SpecLimits.criteria),
  criteriaDigest: z.string().regex(Text.digestPattern),
  state: z.enum(SpecStates),
  approvedBy: z.uuid().nullable(),
  approvedRevision: z.int().positive().nullable(),
});
export type SpecRecord = z.infer<typeof SpecRecordSchema>;

export const SpecCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  summary: z.string().trim().min(1).max(Limits.instructions),
  acceptanceCriteria: z
    .array(z.string().trim().min(1).max(Limits.title))
    .min(1)
    .max(SpecLimits.criteria),
});
export const SpecUpdateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  summary: z.string().trim().min(1).max(Limits.instructions),
  acceptanceCriteria: z
    .array(z.string().trim().min(1).max(Limits.title))
    .min(1)
    .max(SpecLimits.criteria),
});
export const SpecTransitionSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  action: z.enum(SpecTransitionActions),
});
export const SpecReadSchema = z.strictObject({ id: z.uuid() });
export const SpecListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const BacklogAuditSchema = z.strictObject({
  actorId: z.uuid(),
  fromRank: z.int().positive(),
  toRank: z.int().positive(),
  reason: z.string().trim().min(1).max(Limits.title),
  time: z.int().nonnegative(),
});
export const BacklogRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  specId: z.uuid(),
  specRevision: z.int().positive(),
  criteriaDigest: z.string().regex(Text.digestPattern),
  revision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  rank: z.int().positive().max(SpecLimits.rank),
  rationale: z.string().trim().min(1).max(Limits.title),
  dependencies: z.array(z.uuid()).max(SpecLimits.dependencies),
  requiresGrant: z.boolean(),
  state: z.enum(BacklogStates),
  stale: z.boolean(),
  audit: z.array(BacklogAuditSchema).max(SpecLimits.audit),
});
export type BacklogRecord = z.infer<typeof BacklogRecordSchema>;
export const BacklogCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  specId: z.uuid(),
  title: z.string().trim().min(1).max(Limits.title),
  rank: z.int().positive().max(SpecLimits.rank),
  rationale: z.string().trim().min(1).max(Limits.title),
  dependencies: z.array(z.uuid()).max(SpecLimits.dependencies).default([]),
  requiresGrant: z.boolean().default(false),
});
export const BacklogPrioritizeSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  rank: z.int().positive().max(SpecLimits.rank),
  reason: z.string().trim().min(1).max(Limits.title),
});
export const BacklogDispatchSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  grantPresent: z.boolean().default(true),
  complete: z.boolean().default(false),
});
export const BacklogListSchema = z.strictObject({
  specId: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const ReleaseRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  specId: z.uuid(),
  specRevision: z.int().positive(),
  sourceDigest: z.string().regex(Text.digestPattern),
  testPassed: z.boolean(),
  proofPassed: z.boolean(),
  documentsPassed: z.boolean(),
  challengePassed: z.boolean(),
  preparedBy: z.uuid(),
  preparedAt: z.int().nonnegative(),
  publicationState: z.literal(PublicationState.pendingAuthority),
});
export type ReleaseRecord = z.infer<typeof ReleaseRecordSchema>;
export const ReleasePrepareSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  specId: z.uuid(),
  sourceDigest: z.string().regex(Text.digestPattern),
  testPassed: z.boolean(),
  proofPassed: z.boolean(),
  documentsPassed: z.boolean(),
  challengePassed: z.boolean(),
});
export const IncidentRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  specId: z.uuid(),
  summary: z.string().trim().min(1).max(Limits.instructions),
  outcomeConfirmed: z.boolean(),
  state: z.enum(IncidentStates),
  recoveryTaskId: z.uuid(),
  recordedBy: z.uuid(),
  recordedAt: z.int().nonnegative(),
});
export type IncidentRecord = z.infer<typeof IncidentRecordSchema>;
export const IncidentCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  specId: z.uuid(),
  summary: z.string().trim().min(1).max(Limits.instructions),
  outcomeConfirmed: z.boolean(),
  recovered: z.boolean().default(false),
});
export const SpecTraceSchema = z.strictObject({
  spec: SpecRecordSchema,
  backlog: z.array(BacklogRecordSchema).max(Limits.page),
  releases: z.array(ReleaseRecordSchema).max(Limits.page),
  incidents: z.array(IncidentRecordSchema).max(Limits.page),
});
export type SpecTrace = z.infer<typeof SpecTraceSchema>;

export const SpecResultSchema = z.strictObject({ result: SpecRecordSchema });
export const SpecListResultSchema = z.strictObject({
  result: z.array(SpecRecordSchema).max(Limits.page),
});
export const SpecTraceResultSchema = z.strictObject({ result: SpecTraceSchema });
export const BacklogResultSchema = z.strictObject({ result: BacklogRecordSchema });
export const BacklogListResultSchema = z.strictObject({
  result: z.array(BacklogRecordSchema).max(Limits.page),
});
export const ReleaseResultSchema = z.strictObject({ result: ReleaseRecordSchema });
export const IncidentResultSchema = z.strictObject({ result: IncidentRecordSchema });
export const SpecRowsSchema = z.array(z.strictObject({ record: SpecRecordSchema }));
export const BacklogRowsSchema = z.array(z.strictObject({ record: BacklogRecordSchema }));
export const ReleaseRowsSchema = z.array(z.strictObject({ record: ReleaseRecordSchema }));
export const IncidentRowsSchema = z.array(z.strictObject({ record: IncidentRecordSchema }));
export const SpecReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const SpecOperationSchemas = {
  [SpecOperations.create]: {
    toolName: SpecTools[SpecOperations.create],
    input: SpecCreateSchema,
    output: SpecResultSchema,
  },
  [SpecOperations.update]: {
    toolName: SpecTools[SpecOperations.update],
    input: SpecUpdateSchema,
    output: SpecResultSchema,
  },
  [SpecOperations.transition]: {
    toolName: SpecTools[SpecOperations.transition],
    input: SpecTransitionSchema,
    output: SpecResultSchema,
  },
  [SpecOperations.read]: {
    toolName: SpecTools[SpecOperations.read],
    input: SpecReadSchema,
    output: SpecResultSchema,
  },
  [SpecOperations.list]: {
    toolName: SpecTools[SpecOperations.list],
    input: SpecListSchema,
    output: SpecListResultSchema,
  },
  [SpecOperations.trace]: {
    toolName: SpecTools[SpecOperations.trace],
    input: SpecReadSchema,
    output: SpecTraceResultSchema,
  },
  [SpecOperations.backlogCreate]: {
    toolName: SpecTools[SpecOperations.backlogCreate],
    input: BacklogCreateSchema,
    output: BacklogResultSchema,
  },
  [SpecOperations.backlogPrioritize]: {
    toolName: SpecTools[SpecOperations.backlogPrioritize],
    input: BacklogPrioritizeSchema,
    output: BacklogResultSchema,
  },
  [SpecOperations.backlogDispatch]: {
    toolName: SpecTools[SpecOperations.backlogDispatch],
    input: BacklogDispatchSchema,
    output: BacklogResultSchema,
  },
  [SpecOperations.backlogList]: {
    toolName: SpecTools[SpecOperations.backlogList],
    input: BacklogListSchema,
    output: BacklogListResultSchema,
  },
  [SpecOperations.releasePrepare]: {
    toolName: SpecTools[SpecOperations.releasePrepare],
    input: ReleasePrepareSchema,
    output: ReleaseResultSchema,
  },
  [SpecOperations.incidentRecord]: {
    toolName: SpecTools[SpecOperations.incidentRecord],
    input: IncidentCreateSchema,
    output: IncidentResultSchema,
  },
} as const;
