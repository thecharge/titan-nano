import {
  AdapterDeliveryMode,
  AdapterDeliveryModes,
  AdapterLimits,
  AdapterOperations,
  AdapterProviders,
  AdapterTools,
  Limits,
} from "@titan/constants";
import { z } from "zod";

export const AdapterConnectionRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  revision: z.int().positive(),
  provider: z.enum(AdapterProviders),
  name: z.string().trim().min(1).max(Limits.title),
  instanceUrl: z.url(),
  declaredVersion: z.string().trim().min(1).max(Limits.title),
  deliveryMode: z.enum(AdapterDeliveryModes),
  webhookSecret: z.string().min(8).max(Limits.title),
  accessToken: z.string().min(4).max(Limits.title),
  tokenExpiresAt: z.int().nonnegative(),
  revoked: z.boolean(),
  scopes: z.array(z.string().trim().min(1).max(Limits.title)).max(AdapterLimits.maxScopes),
  actorMap: z.record(z.string().min(1), z.uuid()),
});
export type AdapterConnectionRecord = z.infer<typeof AdapterConnectionRecordSchema>;

export const AdapterPublicConnectionSchema = AdapterConnectionRecordSchema.omit({
  webhookSecret: true,
  accessToken: true,
});
export type AdapterPublicConnection = z.infer<typeof AdapterPublicConnectionSchema>;

export const AdapterEventRecordSchema = z.strictObject({
  connectionId: z.uuid(),
  provider: z.enum(AdapterProviders),
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  instanceUrl: z.url(),
  externalActor: z.string().trim().min(1).max(Limits.title),
  mappedMemberId: z.uuid().nullable(),
  threadKey: z.string().trim().min(1).max(Limits.title),
  payloadSummary: z.string().trim().min(1).max(Limits.instructions),
  duplicate: z.boolean(),
});
export type AdapterEventRecord = z.infer<typeof AdapterEventRecordSchema>;

export const AdapterRegisterSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  provider: z.enum(AdapterProviders),
  name: z.string().trim().min(1).max(Limits.title),
  instanceUrl: z.url(),
  declaredVersion: z.string().trim().min(1).max(Limits.title),
  deliveryMode: z.enum(AdapterDeliveryModes).default(AdapterDeliveryMode.webhook),
  webhookSecret: z.string().min(8).max(Limits.title),
  accessToken: z.string().min(4).max(Limits.title),
  tokenExpiresAt: z.int().nonnegative(),
  scopes: z.array(z.string().trim().min(1).max(Limits.title)).max(AdapterLimits.maxScopes),
  actorMap: z.record(z.string().min(1), z.uuid()).default({}),
});

export const AdapterRotateTokenSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  connectionId: z.uuid(),
  expectedRevision: z.int().positive(),
  accessToken: z.string().min(4).max(Limits.title).nullable().default(null),
  tokenExpiresAt: z.int().nonnegative().nullable().default(null),
  revoked: z.boolean().nullable().default(null),
  scopes: z
    .array(z.string().trim().min(1).max(Limits.title))
    .max(AdapterLimits.maxScopes)
    .nullable()
    .default(null),
});

export const AdapterWebhookIngestSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  connectionId: z.uuid(),
  deliveryId: z.string().trim().min(1).max(Limits.requestKey),
  instanceUrl: z.url(),
  externalActor: z.string().trim().min(1).max(Limits.title),
  threadKey: z.string().trim().min(1).max(Limits.title),
  rawPayload: z.string().min(1).max(Limits.instructions),
  signatureHex: z.string().min(1).max(Limits.title),
  requireMappedActor: z.boolean().default(false),
  nowMs: z.int().nonnegative().nullable().default(null),
});

export const AdapterDispatchInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  connectionId: z.uuid(),
  action: z.string().trim().min(1).max(Limits.title),
  requiredScope: z.string().trim().min(1).max(Limits.title),
  targetKey: z.string().trim().min(1).max(Limits.title),
  body: z.string().trim().min(1).max(Limits.instructions),
  nowMs: z.int().nonnegative().nullable().default(null),
});
export type AdapterDispatchInput = z.infer<typeof AdapterDispatchInputSchema>;

export const AdapterDispatchOutcomeSchema = z.strictObject({
  connectionId: z.uuid(),
  provider: z.enum(AdapterProviders),
  action: z.string().trim().min(1).max(Limits.title),
  targetKey: z.string().trim().min(1).max(Limits.title),
  httpStatus: z.int().positive(),
  responseBody: z.string().max(Limits.instructions),
});
export type AdapterDispatchOutcome = z.infer<typeof AdapterDispatchOutcomeSchema>;

export const AdapterListSchema = z.strictObject({
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const AdapterConnectionOutputSchema = z.strictObject({
  result: AdapterPublicConnectionSchema,
});
export const AdapterEventOutputSchema = z.strictObject({ result: AdapterEventRecordSchema });
export const AdapterDispatchOutputSchema = z.strictObject({
  result: AdapterDispatchOutcomeSchema,
});
export const AdapterListOutputSchema = z.strictObject({
  result: z.strictObject({
    connections: z.array(AdapterPublicConnectionSchema),
    events: z.array(AdapterEventRecordSchema),
  }),
});

export const AdapterConnectionRowsSchema = z.array(
  z.strictObject({ record: AdapterConnectionRecordSchema }),
);
export const AdapterEventRowsSchema = z.array(z.strictObject({ record: AdapterEventRecordSchema }));
export const AdapterReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export type AdapterHttpSender = (
  connection: AdapterConnectionRecord,
  request: AdapterDispatchInput,
) => Promise<AdapterDispatchOutcome>;

export const AdapterOperationSchemas = {
  [AdapterOperations.register]: {
    toolName: AdapterTools[AdapterOperations.register],
    input: AdapterRegisterSchema,
    output: AdapterConnectionOutputSchema,
  },
  [AdapterOperations.rotateToken]: {
    toolName: AdapterTools[AdapterOperations.rotateToken],
    input: AdapterRotateTokenSchema,
    output: AdapterConnectionOutputSchema,
  },
  [AdapterOperations.webhookIngest]: {
    toolName: AdapterTools[AdapterOperations.webhookIngest],
    input: AdapterWebhookIngestSchema,
    output: AdapterEventOutputSchema,
  },
  [AdapterOperations.dispatch]: {
    toolName: AdapterTools[AdapterOperations.dispatch],
    input: AdapterDispatchInputSchema,
    output: AdapterDispatchOutputSchema,
  },
  [AdapterOperations.list]: {
    toolName: AdapterTools[AdapterOperations.list],
    input: AdapterListSchema,
    output: AdapterListOutputSchema,
  },
} as const;
