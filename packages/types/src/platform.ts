import {
  AsyncOpStates,
  Limits,
  PlatformLimits,
  PlatformOperations,
  PlatformTools,
  StarterStates,
} from "@titan/constants";
import { z } from "zod";

export const AsyncOperationRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  operationType: z.string().trim().min(1).max(Limits.title),
  title: z.string().trim().min(1).max(Limits.title),
  state: z.enum(AsyncOpStates),
  progressPercent: z.int().min(0).max(PlatformLimits.maxProgress),
  summary: z.string().trim().min(1).max(PlatformLimits.maxPayloadBytes),
  resultRef: z.string().trim().min(1).max(Limits.title).nullable(),
  reconnectSupported: z.literal(true),
  requiresMcpTasksExtension: z.literal(false),
});
export type AsyncOperationRecord = z.infer<typeof AsyncOperationRecordSchema>;

export const AsyncOperationStartSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  operationType: z.string().trim().min(1).max(Limits.title),
  title: z.string().trim().min(1).max(Limits.title),
  summary: z.string().trim().min(1).max(PlatformLimits.maxPayloadBytes),
});

export const AsyncOperationUpdateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  operationId: z.uuid(),
  expectedRevision: z.int().positive(),
  state: z.enum(AsyncOpStates),
  progressPercent: z.int().min(0).max(PlatformLimits.maxProgress),
  summary: z.string().trim().min(1).max(PlatformLimits.maxPayloadBytes),
  resultRef: z.string().trim().min(1).max(Limits.title).nullable().default(null),
});

export const AsyncOperationStatusSchema = z.strictObject({
  operationId: z.uuid(),
});

export const StarterManifestRecordSchema = z.strictObject({
  workspaceId: z.uuid(),
  starterKey: z.string().trim().min(1).max(Limits.title),
  revision: z.int().positive(),
  installedVersion: z.int().positive(),
  availableVersion: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  canonicalBody: z.string().trim().min(1).max(PlatformLimits.maxPayloadBytes),
  activeBody: z.string().trim().min(1).max(PlatformLimits.maxPayloadBytes),
  customized: z.boolean(),
  preservedUserEdit: z.boolean(),
  state: z.enum(StarterStates),
});
export type StarterManifestRecord = z.infer<typeof StarterManifestRecordSchema>;

export const StarterSyncSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  starterKey: z.string().trim().min(1).max(Limits.title),
  version: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  body: z.string().trim().min(1).max(PlatformLimits.maxPayloadBytes),
});
export type StarterSyncInput = z.infer<typeof StarterSyncSchema>;

export const StarterEditSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  starterKey: z.string().trim().min(1).max(Limits.title),
  expectedRevision: z.int().positive(),
  body: z.string().trim().min(1).max(PlatformLimits.maxPayloadBytes),
});

export const StarterRemoveSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  starterKey: z.string().trim().min(1).max(Limits.title),
  expectedRevision: z.int().positive(),
});

export const StarterResetSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  starterKey: z.string().trim().min(1).max(Limits.title),
  expectedRevision: z.int().positive(),
  confirmReset: z.boolean(),
});

export const StarterListSchema = z.strictObject({
  limit: z.int().positive().max(PlatformLimits.maxStarters).default(PlatformLimits.maxStarters),
});

export const ControlManifestInputSchema = z.strictObject({});

export const ControlManifestSchema = z.strictObject({
  dashboardViews: z.array(z.string().min(1)).min(1),
  settingsFields: z.array(z.string().min(1)).min(1),
  featureSwitches: z.array(z.string().min(1)).min(1),
  operationCount: z.int().positive(),
  unregisteredSettings: z.array(z.string()),
});
export type ControlManifest = z.infer<typeof ControlManifestSchema>;

export const AsyncOperationOutputSchema = z.strictObject({ result: AsyncOperationRecordSchema });
export const StarterManifestOutputSchema = z.strictObject({ result: StarterManifestRecordSchema });
export const StarterListOutputSchema = z.strictObject({
  result: z.array(StarterManifestRecordSchema),
});
export const ControlManifestOutputSchema = z.strictObject({ result: ControlManifestSchema });

export const AsyncOperationRowsSchema = z.array(
  z.strictObject({ record: AsyncOperationRecordSchema }),
);
export const StarterManifestRowsSchema = z.array(
  z.strictObject({ record: StarterManifestRecordSchema }),
);
export const PlatformReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const PlatformOperationSchemas = {
  [PlatformOperations.operationStart]: {
    toolName: PlatformTools[PlatformOperations.operationStart],
    input: AsyncOperationStartSchema,
    output: AsyncOperationOutputSchema,
  },
  [PlatformOperations.operationUpdate]: {
    toolName: PlatformTools[PlatformOperations.operationUpdate],
    input: AsyncOperationUpdateSchema,
    output: AsyncOperationOutputSchema,
  },
  [PlatformOperations.operationStatus]: {
    toolName: PlatformTools[PlatformOperations.operationStatus],
    input: AsyncOperationStatusSchema,
    output: AsyncOperationOutputSchema,
  },
  [PlatformOperations.starterSync]: {
    toolName: PlatformTools[PlatformOperations.starterSync],
    input: StarterSyncSchema,
    output: StarterManifestOutputSchema,
  },
  [PlatformOperations.starterEdit]: {
    toolName: PlatformTools[PlatformOperations.starterEdit],
    input: StarterEditSchema,
    output: StarterManifestOutputSchema,
  },
  [PlatformOperations.starterRemove]: {
    toolName: PlatformTools[PlatformOperations.starterRemove],
    input: StarterRemoveSchema,
    output: StarterManifestOutputSchema,
  },
  [PlatformOperations.starterReset]: {
    toolName: PlatformTools[PlatformOperations.starterReset],
    input: StarterResetSchema,
    output: StarterManifestOutputSchema,
  },
  [PlatformOperations.starterList]: {
    toolName: PlatformTools[PlatformOperations.starterList],
    input: StarterListSchema,
    output: StarterListOutputSchema,
  },
  [PlatformOperations.controlManifest]: {
    toolName: PlatformTools[PlatformOperations.controlManifest],
    input: ControlManifestInputSchema,
    output: ControlManifestOutputSchema,
  },
} as const;
