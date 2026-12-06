import {
  ExtensionLimits,
  ExtensionOperations,
  ExtensionProvider,
  ExtensionProviders,
  ExtensionStates,
  ExtensionTools,
  Limits,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const ExtensionRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  activeVersion: z.string().trim().min(1).max(Limits.title),
  namespace: z.string().regex(Text.keyPattern),
  coreApiVersion: z.int().positive(),
  provider: z.enum(ExtensionProviders),
  state: z.enum(ExtensionStates),
  capabilities: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExtensionLimits.maxCapabilities),
  operations: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExtensionLimits.maxOperations),
  dependencies: z.array(z.string().regex(Text.keyPattern)).max(ExtensionLimits.maxDependencies),
});
export type ExtensionRecord = z.infer<typeof ExtensionRecordSchema>;

export const ExtensionEventReceiptSchema = z.strictObject({
  extensionId: z.uuid(),
  provider: z.enum(ExtensionProviders),
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  mappedActorId: z.uuid(),
  action: z.string().trim().min(1).max(Limits.title),
  writeBackUncertain: z.boolean(),
  admitted: z.boolean(),
});
export type ExtensionEventReceipt = z.infer<typeof ExtensionEventReceiptSchema>;

export const ExtensionInstallSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  namespace: z.string().regex(Text.keyPattern),
  version: z.string().trim().min(1).max(Limits.title),
  coreApiVersion: z.int().positive(),
  provider: z.enum(ExtensionProviders).default(ExtensionProvider.custom),
  capabilities: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExtensionLimits.maxCapabilities)
    .default([]),
  operations: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExtensionLimits.maxOperations)
    .default([]),
  dependencies: z
    .array(z.string().regex(Text.keyPattern))
    .max(ExtensionLimits.maxDependencies)
    .default([]),
});

export const ExtensionUpdateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  version: z.string().trim().min(1).max(Limits.title),
  coreApiVersion: z.int().positive(),
  capabilities: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExtensionLimits.maxCapabilities),
  operations: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(ExtensionLimits.maxOperations),
  privilegesApproved: z.boolean().default(false),
});

export const ExtensionRemoveSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
});

export const ExtensionIngressSchema = z.strictObject({
  extensionId: z.uuid(),
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  action: z.string().trim().min(1).max(Limits.title),
  payload: z.string().max(Limits.instructions),
  signature: z.string().max(Limits.title),
  expectedSignature: z.string().max(Limits.title),
  mappedActorId: z.uuid().nullable(),
  originIsTitan: z.boolean().default(false),
  hopCount: z.int().nonnegative().default(0),
  writeBackUncertain: z.boolean().default(false),
});

export const ExtensionReadSchema = z.strictObject({ id: z.uuid() });
export const ExtensionListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const ExtensionResultSchema = z.strictObject({ result: ExtensionRecordSchema });
export const ExtensionListResultSchema = z.strictObject({ result: z.array(ExtensionRecordSchema) });
export const ExtensionIngressResultSchema = z.strictObject({ result: ExtensionEventReceiptSchema });
export const ExtensionRowsSchema = z.array(z.strictObject({ record: ExtensionRecordSchema }));
export const ExtensionEventRowsSchema = z.array(
  z.strictObject({ digest: z.string(), receipt: ExtensionEventReceiptSchema }),
);
export const ExtensionReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const ExtensionOperationSchemas = {
  [ExtensionOperations.install]: {
    toolName: ExtensionTools[ExtensionOperations.install],
    input: ExtensionInstallSchema,
    output: ExtensionResultSchema,
  },
  [ExtensionOperations.update]: {
    toolName: ExtensionTools[ExtensionOperations.update],
    input: ExtensionUpdateSchema,
    output: ExtensionResultSchema,
  },
  [ExtensionOperations.remove]: {
    toolName: ExtensionTools[ExtensionOperations.remove],
    input: ExtensionRemoveSchema,
    output: ExtensionResultSchema,
  },
  [ExtensionOperations.ingress]: {
    toolName: ExtensionTools[ExtensionOperations.ingress],
    input: ExtensionIngressSchema,
    output: ExtensionIngressResultSchema,
  },
  [ExtensionOperations.read]: {
    toolName: ExtensionTools[ExtensionOperations.read],
    input: ExtensionReadSchema,
    output: ExtensionResultSchema,
  },
  [ExtensionOperations.list]: {
    toolName: ExtensionTools[ExtensionOperations.list],
    input: ExtensionListSchema,
    output: ExtensionListResultSchema,
  },
} as const;
