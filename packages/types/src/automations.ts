import {
  AutomationActionKinds,
  AutomationLimits,
  AutomationOperations,
  AutomationRunStates,
  AutomationTools,
  DstAdjustments,
  DstPolicies,
  DstPolicy,
  EmulationModes,
  Limits,
  MissedRunPolicies,
  MissedRunPolicy,
  ScheduleKinds,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const AutomationRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  approvedRevision: z.int().positive().nullable(),
  activeRevision: z.int().positive().nullable(),
  enabled: z.boolean(),
  archived: z.boolean(),
  copiedFromId: z.uuid().nullable(),
  title: z.string().trim().min(1).max(Limits.title),
  purpose: z.string().trim().min(1).max(Limits.instructions),
  actionKind: z.enum(AutomationActionKinds),
  targetId: z.string().trim().min(1).max(Limits.title),
  targetRevision: z.int().positive(),
  requiredTools: z.array(z.string().trim().min(1).max(Limits.title)).max(AutomationLimits.maxTools),
  grants: z.array(z.string().trim().min(1).max(Limits.title)).max(AutomationLimits.maxGrants),
  participants: z.array(z.uuid()).max(AutomationLimits.maxParticipants),
  readers: z.array(z.uuid()).max(AutomationLimits.maxParticipants),
  maxAttempts: z.int().positive().max(AutomationLimits.maxAttempts),
  maxCauseDepth: z.int().positive().max(AutomationLimits.maxCauseDepth),
  budgetLimit: z.int().nonnegative(),
});
export type AutomationRecord = z.infer<typeof AutomationRecordSchema>;

export const ScheduleKindSchema = z.enum(ScheduleKinds);
export type ScheduleKindValue = z.infer<typeof ScheduleKindSchema>;
export const DstPolicySchema = z.enum(DstPolicies);
export type DstPolicyValue = z.infer<typeof DstPolicySchema>;
export const DstAdjustmentSchema = z.enum(DstAdjustments);
export type DstAdjustmentValue = z.infer<typeof DstAdjustmentSchema>;
export const ScheduleOccurrenceSchema = z.strictObject({
  occurrenceKey: z.string().min(1).max(Limits.title),
  localTime: z.string().min(1).max(Limits.title),
  utcTime: z.string().min(1).max(Limits.title),
  timeZone: z.string().min(1).max(Limits.title),
  dstAdjustment: DstAdjustmentSchema,
});
export type ScheduleOccurrence = z.infer<typeof ScheduleOccurrenceSchema>;

export const SchedulePreviewSchema = z.strictObject({
  kind: ScheduleKindSchema,
  profile: z.string().min(1).max(Limits.title),
  timeZone: z.string().min(1).max(Limits.title),
  dstPolicy: DstPolicySchema,
  occurrences: z.array(ScheduleOccurrenceSchema).max(AutomationLimits.maxPreview),
});
export type SchedulePreview = z.infer<typeof SchedulePreviewSchema>;

export const ScheduleRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  automationId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  ownerGeneration: z.int().positive(),
  pinnedAutomationRevision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  kind: z.enum(ScheduleKinds),
  expression: z.string().trim().max(Limits.title).nullable(),
  intervalSeconds: z
    .int()
    .min(AutomationLimits.minIntervalSeconds)
    .max(AutomationLimits.maxIntervalSeconds)
    .nullable(),
  runAt: z.string().trim().max(Limits.title).nullable(),
  timeZone: z.string().trim().min(1).max(Limits.title),
  dstPolicy: z.enum(DstPolicies),
  missedRunPolicy: z.enum(MissedRunPolicies),
  enabled: z.boolean(),
  lastAdmittedUtc: z.string().nullable(),
  skippedCount: z.int().nonnegative(),
});
export type ScheduleRecord = z.infer<typeof ScheduleRecordSchema>;

export const AutomationAttemptSchema = z.strictObject({
  attempt: z.int().positive(),
  state: z.enum(AutomationRunStates),
  leaseToken: z.string().min(1).max(Limits.title),
  error: z.string().max(Limits.instructions).nullable(),
  time: z.int().nonnegative(),
});
export type AutomationAttempt = z.infer<typeof AutomationAttemptSchema>;

export const AutomationRunRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  automationId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  pinnedAutomationRevision: z.int().positive(),
  targetId: z.string().trim().min(1).max(Limits.title),
  targetRevision: z.int().positive(),
  triggerSource: z.string().trim().min(1).max(Limits.title),
  eventKey: z.string().trim().min(1).max(Limits.title),
  correlationId: z.string().trim().min(1).max(Limits.title),
  causeDepth: z.int().nonnegative(),
  state: z.enum(AutomationRunStates),
  leaseToken: z.string().min(1).max(Limits.title),
  effectKey: z.string().min(1).max(Limits.title),
  uncertainEffect: z.boolean(),
  emulated: z.boolean(),
  output: z.string().max(Limits.instructions).nullable(),
  attempts: z.array(AutomationAttemptSchema).max(AutomationLimits.maxAttempts),
});
export type AutomationRunRecord = z.infer<typeof AutomationRunRecordSchema>;

export const SignalReceiptSchema = z.strictObject({
  eventKey: z.string().min(1).max(Limits.title),
  correlationId: z.string().min(1).max(Limits.title),
  automationId: z.uuid(),
  runId: z.uuid(),
  pinnedAutomationRevision: z.int().positive(),
  admitted: z.boolean(),
});
export type SignalReceipt = z.infer<typeof SignalReceiptSchema>;

export const EmulationReportSchema = z.strictObject({
  mode: z.enum(EmulationModes),
  automationId: z.uuid(),
  automationRevision: z.int().positive(),
  emulated: z.boolean(),
  cursorChanged: z.boolean(),
  enabledChanged: z.boolean(),
  succeeded: z.boolean(),
  missingTools: z.array(z.string()),
  stepSummary: z.string().max(Limits.instructions),
  upcoming: z.array(ScheduleOccurrenceSchema).max(AutomationLimits.maxPreview),
});
export type EmulationReport = z.infer<typeof EmulationReportSchema>;

export const AutomationCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  purpose: z.string().trim().min(1).max(Limits.instructions),
  actionKind: z.enum(AutomationActionKinds),
  targetId: z.string().trim().min(1).max(Limits.title),
  targetRevision: z.int().positive().default(1),
  requiredTools: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(AutomationLimits.maxTools)
    .default([]),
  grants: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(AutomationLimits.maxGrants)
    .default([]),
  participants: z.array(z.uuid()).max(AutomationLimits.maxParticipants).default([]),
  readers: z.array(z.uuid()).max(AutomationLimits.maxParticipants).default([]),
  maxAttempts: z.int().positive().max(AutomationLimits.maxAttempts).default(3),
  maxCauseDepth: z.int().positive().max(AutomationLimits.maxCauseDepth).default(4),
  budgetLimit: z.int().nonnegative().default(100),
});
export const AutomationUpdateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  purpose: z.string().trim().min(1).max(Limits.instructions),
  targetId: z.string().trim().min(1).max(Limits.title),
  targetRevision: z.int().positive(),
  requiredTools: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(AutomationLimits.maxTools)
    .default([]),
  grants: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(AutomationLimits.maxGrants)
    .default([]),
});
export const AutomationCopySchema = z.strictObject({
  id: z.uuid(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
});
export const AutomationActivateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  approveRevision: z.int().positive().nullable().default(null),
  enable: z.boolean(),
  availableTools: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(AutomationLimits.maxTools)
    .default([...AutomationLimits.allowedToolchains]),
});
export const AutomationReadSchema = z.strictObject({ id: z.uuid() });
export const AutomationListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const ScheduleCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  automationId: z.uuid(),
  title: z.string().trim().min(1).max(Limits.title),
  kind: z.enum(ScheduleKinds),
  expression: z.string().trim().max(Limits.title).nullable().default(null),
  intervalSeconds: z
    .int()
    .min(AutomationLimits.minIntervalSeconds)
    .max(AutomationLimits.maxIntervalSeconds)
    .nullable()
    .default(null),
  runAt: z.string().trim().max(Limits.title).nullable().default(null),
  timeZone: z.string().trim().min(1).max(Limits.title).default(AutomationLimits.defaultZone),
  dstPolicy: z.enum(DstPolicies).default(DstPolicy.shift),
  missedRunPolicy: z.enum(MissedRunPolicies).default(MissedRunPolicy.catchUpBounded),
});
export const ScheduleUpdateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  expression: z.string().trim().max(Limits.title).nullable().default(null),
  intervalSeconds: z
    .int()
    .min(AutomationLimits.minIntervalSeconds)
    .max(AutomationLimits.maxIntervalSeconds)
    .nullable()
    .default(null),
  runAt: z.string().trim().max(Limits.title).nullable().default(null),
  timeZone: z.string().trim().min(1).max(Limits.title).default(AutomationLimits.defaultZone),
  dstPolicy: z.enum(DstPolicies).default(DstPolicy.shift),
  missedRunPolicy: z.enum(MissedRunPolicies).default(MissedRunPolicy.catchUpBounded),
});
export const SchedulePreviewInputSchema = z.strictObject({
  kind: ScheduleKindSchema,
  expression: z.string().trim().max(Limits.title).nullable().default(null),
  intervalSeconds: z
    .int()
    .min(AutomationLimits.minIntervalSeconds)
    .max(AutomationLimits.maxIntervalSeconds)
    .nullable()
    .default(null),
  runAt: z.string().trim().max(Limits.title).nullable().default(null),
  timeZone: z.string().trim().min(1).max(Limits.title).default(AutomationLimits.defaultZone),
  dstPolicy: DstPolicySchema.default(DstPolicy.shift),
  fromUtc: z.string().trim().min(1).max(Limits.title),
  count: z.int().positive().max(AutomationLimits.maxPreview).default(5),
});
export type SchedulePreviewInput = z.infer<typeof SchedulePreviewInputSchema>;
export const ScheduleControlSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  enabled: z.boolean(),
});
export const ScheduleListSchema = z.strictObject({
  automationId: z.uuid().nullable().default(null),
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const AutomationSignalSchema = z.strictObject({
  automationId: z.uuid(),
  source: z.string().trim().min(1).max(Limits.title),
  eventKey: z.string().trim().min(1).max(Limits.requestKey),
  correlationId: z
    .string()
    .trim()
    .min(1)
    .max(Limits.title)
    .default(AutomationLimits.defaultCorrelation),
  payload: z.string().max(AutomationLimits.maxPayloadBytes).default(Text.empty),
  causeDepth: z.int().nonnegative().default(0),
  signature: z.string().max(Limits.title).nullable().default(null),
  expectedSignature: z.string().max(Limits.title).nullable().default(null),
  requiredGrant: z.string().trim().max(Limits.title).nullable().default(null),
});
export const AutomationAdmitDueSchema = z.strictObject({
  scheduleId: z.uuid(),
  ownerGeneration: z.int().positive(),
  nowUtc: z.string().trim().min(1).max(Limits.title),
  requestKey: z.string().min(1).max(Limits.requestKey),
});
export const AutomationEmulateSchema = z.strictObject({
  automationId: z.uuid(),
  mode: z.enum(EmulationModes),
  fromUtc: z.string().trim().min(1).max(Limits.title),
  liveTestGranted: z.boolean().default(false),
  attemptLiveEscape: z.boolean().default(false),
  mockFailure: z.string().trim().max(Limits.title).nullable().default(null),
  availableTools: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(AutomationLimits.maxTools)
    .default([...AutomationLimits.allowedToolchains]),
  scheduleId: z.uuid().nullable().default(null),
});
export const AutomationRunActionSchema = z.strictObject({
  runId: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  leaseToken: z.string().min(1).max(Limits.title),
  nextState: z.enum(AutomationRunStates),
  output: z.string().max(Limits.instructions).nullable().default(null),
  error: z.string().max(Limits.instructions).nullable().default(null),
  reconcileUncertain: z.boolean().default(false),
  retry: z.boolean().default(false),
});
export const AutomationRunsListSchema = z.strictObject({
  automationId: z.uuid().nullable().default(null),
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const AutomationResultSchema = z.strictObject({ result: AutomationRecordSchema });
export const AutomationListResultSchema = z.strictObject({
  result: z.array(AutomationRecordSchema),
});
export const ScheduleResultSchema = z.strictObject({ result: ScheduleRecordSchema });
export const ScheduleListResultSchema = z.strictObject({ result: z.array(ScheduleRecordSchema) });
export const SchedulePreviewResultSchema = z.strictObject({ result: SchedulePreviewSchema });
export const SignalReceiptResultSchema = z.strictObject({ result: SignalReceiptSchema });
export const AutomationAdmitResultSchema = z.strictObject({
  result: z.strictObject({
    scheduleId: z.uuid(),
    admittedRunIds: z.array(z.uuid()),
    skippedCount: z.int().nonnegative(),
  }),
});
export const EmulationReportResultSchema = z.strictObject({ result: EmulationReportSchema });
export const AutomationRunResultSchema = z.strictObject({ result: AutomationRunRecordSchema });
export const AutomationRunsListResultSchema = z.strictObject({
  result: z.array(AutomationRunRecordSchema),
});

export const AutomationRowsSchema = z.array(z.strictObject({ record: AutomationRecordSchema }));
export const ScheduleRowsSchema = z.array(z.strictObject({ record: ScheduleRecordSchema }));
export const AutomationRunRowsSchema = z.array(
  z.strictObject({ record: AutomationRunRecordSchema }),
);
export const SignalRowsSchema = z.array(
  z.strictObject({ digest: z.string(), receipt: SignalReceiptSchema }),
);
export const OccurrenceRowsSchema = z.array(z.strictObject({ run_id: z.uuid() }));
export const AutomationReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const AutomationOperationSchemas = {
  [AutomationOperations.create]: {
    toolName: AutomationTools[AutomationOperations.create],
    input: AutomationCreateSchema,
    output: AutomationResultSchema,
  },
  [AutomationOperations.update]: {
    toolName: AutomationTools[AutomationOperations.update],
    input: AutomationUpdateSchema,
    output: AutomationResultSchema,
  },
  [AutomationOperations.copy]: {
    toolName: AutomationTools[AutomationOperations.copy],
    input: AutomationCopySchema,
    output: AutomationResultSchema,
  },
  [AutomationOperations.activate]: {
    toolName: AutomationTools[AutomationOperations.activate],
    input: AutomationActivateSchema,
    output: AutomationResultSchema,
  },
  [AutomationOperations.read]: {
    toolName: AutomationTools[AutomationOperations.read],
    input: AutomationReadSchema,
    output: AutomationResultSchema,
  },
  [AutomationOperations.list]: {
    toolName: AutomationTools[AutomationOperations.list],
    input: AutomationListSchema,
    output: AutomationListResultSchema,
  },
  [AutomationOperations.scheduleCreate]: {
    toolName: AutomationTools[AutomationOperations.scheduleCreate],
    input: ScheduleCreateSchema,
    output: ScheduleResultSchema,
  },
  [AutomationOperations.scheduleUpdate]: {
    toolName: AutomationTools[AutomationOperations.scheduleUpdate],
    input: ScheduleUpdateSchema,
    output: ScheduleResultSchema,
  },
  [AutomationOperations.schedulePreview]: {
    toolName: AutomationTools[AutomationOperations.schedulePreview],
    input: SchedulePreviewInputSchema,
    output: SchedulePreviewResultSchema,
  },
  [AutomationOperations.scheduleControl]: {
    toolName: AutomationTools[AutomationOperations.scheduleControl],
    input: ScheduleControlSchema,
    output: ScheduleResultSchema,
  },
  [AutomationOperations.scheduleList]: {
    toolName: AutomationTools[AutomationOperations.scheduleList],
    input: ScheduleListSchema,
    output: ScheduleListResultSchema,
  },
  [AutomationOperations.signal]: {
    toolName: AutomationTools[AutomationOperations.signal],
    input: AutomationSignalSchema,
    output: SignalReceiptResultSchema,
  },
  [AutomationOperations.admitDue]: {
    toolName: AutomationTools[AutomationOperations.admitDue],
    input: AutomationAdmitDueSchema,
    output: AutomationAdmitResultSchema,
  },
  [AutomationOperations.emulate]: {
    toolName: AutomationTools[AutomationOperations.emulate],
    input: AutomationEmulateSchema,
    output: EmulationReportResultSchema,
  },
  [AutomationOperations.runAction]: {
    toolName: AutomationTools[AutomationOperations.runAction],
    input: AutomationRunActionSchema,
    output: AutomationRunResultSchema,
  },
  [AutomationOperations.runsList]: {
    toolName: AutomationTools[AutomationOperations.runsList],
    input: AutomationRunsListSchema,
    output: AutomationRunsListResultSchema,
  },
} as const;
