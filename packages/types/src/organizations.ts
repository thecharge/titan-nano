import {
  Limits,
  OrgAccountKinds,
  OrgBillingMode,
  OrgBillingModes,
  OrgLifecycleActions,
  OrgLimits,
  OrgMemberActions,
  OrgMemberRoles,
  OrgOperations,
  OrgTools,
} from "@titan/constants";
import { z } from "zod";

export const OrgServiceSpecSchema = z.strictObject({
  key: z.string().trim().min(1).max(Limits.title),
  privateOnly: z.boolean(),
  dependsOn: z.array(z.string().trim().min(1).max(Limits.title)).max(16),
});
export type OrgServiceSpec = z.infer<typeof OrgServiceSpecSchema>;

export const OrgPlanSpecSchema = z.strictObject({
  key: z.string().trim().min(1).max(Limits.title),
  publiclyListed: z.boolean(),
  includedServices: z.array(z.string().trim().min(1).max(Limits.title)).max(OrgLimits.maxServices),
  features: z.array(z.string().trim().min(1).max(Limits.title)).max(32),
  monthlyBudget: z.int().nonnegative(),
});
export type OrgPlanSpec = z.infer<typeof OrgPlanSpecSchema>;

export const OrgCatalogRecordSchema = z.strictObject({
  workspaceId: z.uuid(),
  revision: z.int().positive(),
  productName: z.string().trim().min(1).max(Limits.title),
  services: z.array(OrgServiceSpecSchema).max(OrgLimits.maxServices),
  plans: z.array(OrgPlanSpecSchema).max(OrgLimits.maxPlans),
});
export type OrgCatalogRecord = z.infer<typeof OrgCatalogRecordSchema>;

export const OrgCatalogSaveSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  productName: z.string().trim().min(1).max(Limits.title),
  services: z.array(OrgServiceSpecSchema).min(1).max(OrgLimits.maxServices),
  plans: z.array(OrgPlanSpecSchema).min(1).max(OrgLimits.maxPlans),
});

export const OrgMemberRecordSchema = z.strictObject({
  memberId: z.uuid(),
  role: z.enum(OrgMemberRoles),
  enrolled: z.boolean(),
  activeWorkspaceId: z.uuid(),
  delegatedBy: z.uuid().nullable(),
});
export type OrgMemberRecord = z.infer<typeof OrgMemberRecordSchema>;

export const OrgAccountRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  revision: z.int().positive(),
  name: z.string().trim().min(1).max(Limits.title),
  kind: z.enum(OrgAccountKinds),
  seatLimit: z.int().positive().max(OrgLimits.maxMembers),
  members: z.array(OrgMemberRecordSchema).max(OrgLimits.maxMembers),
  billingMode: z.enum(OrgBillingModes),
  planKey: z.string().trim().min(1).max(Limits.title),
  scheduledPlanKey: z.string().trim().min(1).max(Limits.title).nullable(),
  budgetLimit: z.int().nonnegative(),
  usageConsumed: z.int().nonnegative(),
  processedEventIds: z
    .array(z.string().trim().min(1).max(Limits.requestKey))
    .max(OrgLimits.maxEvents),
  archived: z.boolean(),
  legalHold: z.boolean(),
  retainedExportCount: z.int().nonnegative(),
  activeItemIds: z.array(z.uuid()).max(OrgLimits.maxItems),
  purgedTombstoneIds: z.array(z.uuid()).max(OrgLimits.maxItems),
});
export type OrgAccountRecord = z.infer<typeof OrgAccountRecordSchema>;

export const OrgOnboardSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  name: z.string().trim().min(1).max(Limits.title),
  kind: z.enum(OrgAccountKinds),
  ownerMemberId: z.uuid(),
  seatLimit: z.int().positive().max(OrgLimits.maxMembers).default(5),
  billingMode: z.enum(OrgBillingModes).default(OrgBillingMode.free),
  planKey: z.string().trim().min(1).max(Limits.title),
  budgetLimit: z.int().nonnegative().default(100),
  initialItemIds: z.array(z.uuid()).max(OrgLimits.maxItems).default([]),
});

export const OrgMemberActionInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  orgId: z.uuid(),
  expectedRevision: z.int().positive(),
  action: z.enum(OrgMemberActions),
  memberId: z.uuid(),
  role: z.enum(OrgMemberRoles).nullable().default(null),
  targetWorkspaceId: z.uuid().nullable().default(null),
  delegatedBy: z.uuid().nullable().default(null),
});
export type OrgMemberActionInput = z.infer<typeof OrgMemberActionInputSchema>;

export const OrgBillingApplySchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  orgId: z.uuid(),
  expectedRevision: z.int().positive(),
  providerEventId: z.string().trim().min(1).max(Limits.requestKey).nullable().default(null),
  billingMode: z.enum(OrgBillingModes).nullable().default(null),
  planKey: z.string().trim().min(1).max(Limits.title).nullable().default(null),
  scheduledPlanKey: z.string().trim().min(1).max(Limits.title).nullable().default(null),
  usageDelta: z.int().nonnegative().default(0),
});
export type OrgBillingApplyInput = z.infer<typeof OrgBillingApplySchema>;

export const OrgLifecycleInputSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  orgId: z.uuid(),
  expectedRevision: z.int().positive(),
  action: z.enum(OrgLifecycleActions),
  itemIds: z.array(z.uuid()).max(OrgLimits.maxItems).default([]),
});
export type OrgLifecycleInput = z.infer<typeof OrgLifecycleInputSchema>;

export const OrgReadSchema = z.strictObject({
  orgId: z.uuid(),
});

export const OrgListSchema = z.strictObject({
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const OrgCatalogResultSchema = z.strictObject({ result: OrgCatalogRecordSchema });
export const OrgAccountResultSchema = z.strictObject({ result: OrgAccountRecordSchema });
export const OrgLifecycleResultSchema = z.strictObject({
  result: z.strictObject({
    account: OrgAccountRecordSchema,
    retainedCopyCount: z.int().nonnegative(),
    blockedResurrectionIds: z.array(z.uuid()),
  }),
});
export const OrgReadResultSchema = z.strictObject({
  result: z.strictObject({
    account: OrgAccountRecordSchema,
    catalog: OrgCatalogRecordSchema.nullable(),
  }),
});
export const OrgListResultSchema = z.strictObject({
  result: z.strictObject({
    accounts: z.array(OrgAccountRecordSchema),
    catalog: OrgCatalogRecordSchema.nullable(),
  }),
});

export const OrgCatalogRowsSchema = z.array(z.strictObject({ record: OrgCatalogRecordSchema }));
export const OrgAccountRowsSchema = z.array(z.strictObject({ record: OrgAccountRecordSchema }));
export const OrgReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const OrgOperationSchemas = {
  [OrgOperations.catalogSave]: {
    toolName: OrgTools[OrgOperations.catalogSave],
    input: OrgCatalogSaveSchema,
    output: OrgCatalogResultSchema,
  },
  [OrgOperations.onboard]: {
    toolName: OrgTools[OrgOperations.onboard],
    input: OrgOnboardSchema,
    output: OrgAccountResultSchema,
  },
  [OrgOperations.memberAction]: {
    toolName: OrgTools[OrgOperations.memberAction],
    input: OrgMemberActionInputSchema,
    output: OrgAccountResultSchema,
  },
  [OrgOperations.billingApply]: {
    toolName: OrgTools[OrgOperations.billingApply],
    input: OrgBillingApplySchema,
    output: OrgAccountResultSchema,
  },
  [OrgOperations.lifecycle]: {
    toolName: OrgTools[OrgOperations.lifecycle],
    input: OrgLifecycleInputSchema,
    output: OrgLifecycleResultSchema,
  },
  [OrgOperations.read]: {
    toolName: OrgTools[OrgOperations.read],
    input: OrgReadSchema,
    output: OrgReadResultSchema,
  },
  [OrgOperations.list]: {
    toolName: OrgTools[OrgOperations.list],
    input: OrgListSchema,
    output: OrgListResultSchema,
  },
} as const;
