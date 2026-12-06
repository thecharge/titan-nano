import {
  CalibrationLimits,
  CalibrationOperations,
  CalibrationTools,
  GateModes,
  Limits,
  PredictionLabels,
} from "@titan/constants";
import { z } from "zod";

export const CalibrationCaseSchema = z.strictObject({
  id: z.string().trim().min(1).max(Limits.title),
  expected: z.boolean(),
  provenance: z.string().trim().min(1).max(Limits.title),
});
export type CalibrationCase = z.infer<typeof CalibrationCaseSchema>;
export const CalibrationPredictionSchema = z.strictObject({
  caseId: z.string().trim().min(1).max(Limits.title),
  predicted: z.enum(PredictionLabels),
});
export type CalibrationPrediction = z.infer<typeof CalibrationPredictionSchema>;
export const CalibrationReportSchema = z.strictObject({
  id: z.uuid(),
  datasetRevision: z.int().positive(),
  evaluatorVersion: z.string().trim().min(1).max(Limits.title),
  sampleCount: z.int().positive(),
  contaminated: z.boolean(),
  contaminatedCaseIds: z.array(z.string()).max(CalibrationLimits.cases),
  falseAcceptanceRate: z.number().min(0).max(1),
  falseRejectionRate: z.number().min(0).max(1),
  abstentionRate: z.number().min(0).max(1),
  coverage: z.number().min(0).max(1),
  uncertainty: z.number().min(0).max(1),
  passedPolicy: z.boolean(),
  stale: z.boolean(),
  time: z.int().nonnegative(),
});
export type CalibrationReport = z.infer<typeof CalibrationReportSchema>;
export const CalibrationLabelChangeSchema = z.strictObject({
  caseId: z.string().trim().min(1).max(Limits.title),
  previousExpected: z.boolean(),
  newExpected: z.boolean(),
});
export type CalibrationLabelChange = z.infer<typeof CalibrationLabelChangeSchema>;
export const CalibrationAdjudicationSchema = CalibrationLabelChangeSchema.extend({
  reason: z.string().trim().min(1).max(Limits.title),
  actorId: z.uuid(),
  time: z.int().nonnegative(),
});
export type CalibrationAdjudication = z.infer<typeof CalibrationAdjudicationSchema>;
export const CalibrationRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  domain: z.string().trim().min(1).max(Limits.title),
  evaluatorVersion: z.string().trim().min(1).max(Limits.title),
  maxFalseAcceptance: z.number().min(0).max(1),
  maxFalseRejection: z.number().min(0).max(1),
  minCoverage: z.number().min(0).max(1),
  gateMode: z.enum(GateModes),
  recalibrationRequired: z.boolean(),
  cases: z.array(CalibrationCaseSchema).min(1).max(CalibrationLimits.cases),
  exposedCaseIds: z.array(z.string()).max(CalibrationLimits.cases),
  reports: z.array(CalibrationReportSchema).max(CalibrationLimits.reports),
  adjudications: z.array(CalibrationAdjudicationSchema).max(CalibrationLimits.adjudications),
});
export type CalibrationRecord = z.infer<typeof CalibrationRecordSchema>;
export const CalibrationDatasetSchema = z.strictObject({
  id: z.uuid().nullable().default(null),
  expectedRevision: z.int().positive().nullable().default(null),
  requestKey: z.string().min(1).max(Limits.requestKey),
  domain: z.string().trim().min(1).max(Limits.title),
  evaluatorVersion: z.string().trim().min(1).max(Limits.title),
  maxFalseAcceptance: z.number().min(0).max(1).default(0.05),
  maxFalseRejection: z.number().min(0).max(1).default(0.2),
  minCoverage: z.number().min(0).max(1).default(0.7),
  cases: z.array(CalibrationCaseSchema).min(1).max(CalibrationLimits.cases),
  exposedCaseIds: z.array(z.string()).max(CalibrationLimits.cases).default([]),
  adjudicationReason: z.string().trim().min(1).max(Limits.title).nullable().default(null),
});
export const CalibrationEvaluateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  evaluatorVersion: z.string().trim().min(1).max(Limits.title),
  predictions: z.array(CalibrationPredictionSchema).min(1).max(CalibrationLimits.cases),
});
export const CalibrationPolicySchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  targetDomain: z.string().trim().min(1).max(Limits.title),
  evaluatorVersion: z.string().trim().min(1).max(Limits.title),
  requestedMode: z.enum(GateModes),
  observedErrorRate: z.number().min(0).max(1).nullable().default(null),
});
export const CalibrationReadSchema = z.strictObject({ id: z.uuid() });
export const CalibrationListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const CalibrationResultSchema = z.strictObject({ result: CalibrationRecordSchema });
export const CalibrationListResultSchema = z.strictObject({
  result: z.array(CalibrationRecordSchema).max(Limits.page),
});
export const CalibrationRowsSchema = z.array(z.strictObject({ record: CalibrationRecordSchema }));
export const CalibrationReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: CalibrationRecordSchema }),
);
export const CalibrationOperationSchemas = {
  [CalibrationOperations.datasetSave]: {
    toolName: CalibrationTools[CalibrationOperations.datasetSave],
    input: CalibrationDatasetSchema,
    output: CalibrationResultSchema,
  },
  [CalibrationOperations.evaluate]: {
    toolName: CalibrationTools[CalibrationOperations.evaluate],
    input: CalibrationEvaluateSchema,
    output: CalibrationResultSchema,
  },
  [CalibrationOperations.policyUpdate]: {
    toolName: CalibrationTools[CalibrationOperations.policyUpdate],
    input: CalibrationPolicySchema,
    output: CalibrationResultSchema,
  },
  [CalibrationOperations.read]: {
    toolName: CalibrationTools[CalibrationOperations.read],
    input: CalibrationReadSchema,
    output: CalibrationResultSchema,
  },
  [CalibrationOperations.list]: {
    toolName: CalibrationTools[CalibrationOperations.list],
    input: CalibrationListSchema,
    output: CalibrationListResultSchema,
  },
} as const;
