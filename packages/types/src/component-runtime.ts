import {
  ComponentJobStates,
  ComponentRecoveryActions,
  ComponentRuntimeLimits,
  ComponentRuntimeOperations,
  ComponentRuntimeTools,
  Limits,
  Text,
} from "@titan/constants";
import { z } from "zod";
import { CatalogContentSchema } from "./catalog.ts";

export const ComponentJobStateSchema = z.enum(ComponentJobStates);
export const ComponentRecoveryActionSchema = z.enum(ComponentRecoveryActions);

export const ComponentDiscoverySchema = z.strictObject({
  componentId: z.uuid(),
  revision: z.int().positive(),
  connectionType: z.string(),
  circuitOpen: z.boolean(),
  consecutiveFailures: z.int().nonnegative(),
  routes: z.array(
    z.strictObject({
      key: z.string(),
      target: z.string(),
      description: z.string(),
    }),
  ),
  settingsCount: z.int().nonnegative(),
  redactedSecretCount: z.int().nonnegative(),
});
export type ComponentDiscovery = z.infer<typeof ComponentDiscoverySchema>;

export const ComponentJobRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  componentId: z.uuid(),
  componentRevision: z.int().positive(),
  actorId: z.uuid(),
  revision: z.int().positive(),
  routeKey: z.string().regex(Text.keyPattern),
  effectKey: z.uuid(),
  attempts: z.int().positive(),
  state: ComponentJobStateSchema,
  output: z.string().max(Limits.instructions).nullable(),
  error: z.string().max(Limits.instructions).nullable(),
  time: z.int().nonnegative(),
});
export type ComponentJobRecord = z.infer<typeof ComponentJobRecordSchema>;

export const ComponentDispatchOutcomeSchema = z.strictObject({
  state: ComponentJobStateSchema,
  output: z.string().max(Limits.instructions).nullable(),
  error: z.string().max(Limits.instructions).nullable(),
});
export type ComponentDispatchOutcome = z.infer<typeof ComponentDispatchOutcomeSchema>;

export type ComponentDispatcher = (
  connectionType: string,
  endpoint: string,
  language: string,
  code: string,
  routeKey: string,
  payload: string,
  timeoutMs: number,
) => Promise<ComponentDispatchOutcome>;

export const ComponentDiscoverInputSchema = z.strictObject({
  componentId: z.uuid(),
  revision: z.int().positive(),
});

export const ComponentInvokeInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  componentId: z.uuid(),
  revision: z.int().positive(),
  routeKey: z.string().regex(Text.keyPattern),
  payload: z.string().max(Limits.instructions).default(Text.empty),
  simulateLostReply: z.boolean().default(false),
});

export const ComponentRecoverInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  jobId: z.uuid(),
  expectedRevision: z.int().positive(),
  action: ComponentRecoveryActionSchema,
  reconciledOutput: z.string().max(Limits.instructions).nullable().default(null),
});

export const ComponentJobsInputSchema = z.strictObject({
  componentId: z.uuid().nullable().default(null),
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const LegacyImportEntrySchema = z.strictObject({
  entryKey: z.string().regex(Text.keyPattern),
  content: CatalogContentSchema,
});
export type LegacyImportEntry = z.infer<typeof LegacyImportEntrySchema>;

export const LegacyImportInputSchema = z.strictObject({
  batchKey: z.string().min(1).max(Limits.requestKey),
  storageVersion: z.int().positive(),
  entries: z.array(LegacyImportEntrySchema).min(1).max(ComponentRuntimeLimits.maxImportEntries),
});

export const LegacyImportPreviewResultDataSchema = z.strictObject({
  batchKey: z.string(),
  storageVersion: z.int().positive(),
  compatible: z.boolean(),
  totalEntries: z.int().nonnegative(),
  alreadyImported: z.int().nonnegative(),
  pendingImport: z.int().nonnegative(),
  duplicateKeys: z.array(z.string()),
});
export type LegacyImportPreviewData = z.infer<typeof LegacyImportPreviewResultDataSchema>;

export const LegacyImportApplyResultDataSchema = z.strictObject({
  batchKey: z.string(),
  importedCount: z.int().nonnegative(),
  skippedCount: z.int().nonnegative(),
  catalogIds: z.array(z.uuid()),
});
export type LegacyImportApplyData = z.infer<typeof LegacyImportApplyResultDataSchema>;

export const ComponentDiscoverResultSchema = z.strictObject({ result: ComponentDiscoverySchema });
export const ComponentJobResultSchema = z.strictObject({ result: ComponentJobRecordSchema });
export const ComponentJobsResultSchema = z.strictObject({
  result: z.array(ComponentJobRecordSchema),
});
export const LegacyImportPreviewResultSchema = z.strictObject({
  result: LegacyImportPreviewResultDataSchema,
});
export const LegacyImportApplyResultSchema = z.strictObject({
  result: LegacyImportApplyResultDataSchema,
});

export const ComponentJobRowsSchema = z.array(z.strictObject({ record: ComponentJobRecordSchema }));
export const ComponentCircuitRowsSchema = z.array(
  z.strictObject({ failures: z.int().nonnegative(), opened: z.boolean() }),
);
export const ImportEntryRowsSchema = z.array(
  z.strictObject({ entryKey: z.string(), catalogId: z.uuid() }),
);
export const ComponentReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const ComponentRuntimeOperationSchemas = {
  [ComponentRuntimeOperations.discover]: {
    toolName: ComponentRuntimeTools[ComponentRuntimeOperations.discover],
    input: ComponentDiscoverInputSchema,
    output: ComponentDiscoverResultSchema,
  },
  [ComponentRuntimeOperations.invoke]: {
    toolName: ComponentRuntimeTools[ComponentRuntimeOperations.invoke],
    input: ComponentInvokeInputSchema,
    output: ComponentJobResultSchema,
  },
  [ComponentRuntimeOperations.recover]: {
    toolName: ComponentRuntimeTools[ComponentRuntimeOperations.recover],
    input: ComponentRecoverInputSchema,
    output: ComponentJobResultSchema,
  },
  [ComponentRuntimeOperations.jobs]: {
    toolName: ComponentRuntimeTools[ComponentRuntimeOperations.jobs],
    input: ComponentJobsInputSchema,
    output: ComponentJobsResultSchema,
  },
  [ComponentRuntimeOperations.importPreview]: {
    toolName: ComponentRuntimeTools[ComponentRuntimeOperations.importPreview],
    input: LegacyImportInputSchema,
    output: LegacyImportPreviewResultSchema,
  },
  [ComponentRuntimeOperations.importApply]: {
    toolName: ComponentRuntimeTools[ComponentRuntimeOperations.importApply],
    input: LegacyImportInputSchema,
    output: LegacyImportApplyResultSchema,
  },
} as const;
