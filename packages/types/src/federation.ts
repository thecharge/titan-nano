import {
  FederationLimits,
  FederationLinkStates,
  FederationModes,
  FederationOperations,
  FederationTools,
  GraphVisibilities,
  Limits,
} from "@titan/constants";
import { z } from "zod";

export const FederationNodeSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  orgId: z.string().trim().min(1).max(Limits.title),
  name: z.string().trim().min(1).max(Limits.title),
  mode: z.enum(FederationModes),
  parentNodeId: z.uuid().nullable(),
  protocolVersion: z.int().positive(),
  linkState: z.enum(FederationLinkStates),
  coordinatorTerm: z.int().positive(),
  isCoordinator: z.boolean(),
  activeWorkCount: z.int().nonnegative(),
});
export type FederationNode = z.infer<typeof FederationNodeSchema>;

export const FederationGraphRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  originNodeId: z.uuid(),
  revision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  visibility: z.enum(GraphVisibilities),
  coordinatorTerm: z.int().positive(),
  cursor: z.int().nonnegative(),
  retracted: z.boolean(),
  privateDependencies: z.array(z.uuid()).max(FederationLimits.maxDependencies),
});
export type FederationGraphRecord = z.infer<typeof FederationGraphRecordSchema>;

export const FederationJoinSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  orgId: z.string().trim().min(1).max(Limits.title),
  name: z.string().trim().min(1).max(Limits.title),
  mode: z.enum(FederationModes),
  parentNodeId: z.uuid().nullable().default(null),
  protocolVersion: z.int().positive().default(FederationLimits.protocolVersion),
  isCoordinator: z.boolean().default(false),
  activeWorkCount: z.int().nonnegative().default(0),
});

export const FederationSucceedSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  nodeId: z.uuid(),
  expectedRevision: z.int().positive(),
  newTerm: z.int().positive(),
});

export const FederationLinkStateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  nodeId: z.uuid(),
  expectedRevision: z.int().positive(),
  linkState: z.enum(FederationLinkStates),
  forceLeave: z.boolean().default(false),
});

export const FederationSyncSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  nodeId: z.uuid(),
  graphId: z.uuid().nullable().default(null),
  expectedRevision: z.int().positive().nullable().default(null),
  title: z.string().trim().min(1).max(Limits.title),
  visibility: z.enum(GraphVisibilities),
  coordinatorTerm: z.int().positive(),
  cursor: z.int().nonnegative().default(1),
  quorumAvailable: z.boolean().default(true),
  requestedByParent: z.boolean().default(false),
  privateDependencies: z.array(z.uuid()).max(FederationLimits.maxDependencies).default([]),
});

export const FederationRetractSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  graphId: z.uuid(),
  expectedRevision: z.int().positive(),
  coordinatorTerm: z.int().positive(),
});

export const FederationListSchema = z.strictObject({
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const FederationReplicateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  localNodeId: z.uuid(),
  remotePeerOrigin: z.url().max(Limits.title),
  remoteNodeId: z.uuid(),
  traceparent: z.string().trim().min(1).max(Limits.title).optional(),
});

export const FederationReplicateOutcomeSchema = z.strictObject({
  replicated: z.int().nonnegative(),
  skippedPrivate: z.int().nonnegative(),
  rejected: z.int().nonnegative(),
  remoteOrigin: z.string().min(1),
  traceparent: z.string().min(1),
});
export type FederationReplicateOutcome = z.infer<typeof FederationReplicateOutcomeSchema>;
export const FederationReplicateResultSchema = z.strictObject({
  result: FederationReplicateOutcomeSchema,
});

export const FederationNodeResultSchema = z.strictObject({ result: FederationNodeSchema });
export const FederationGraphResultSchema = z.strictObject({ result: FederationGraphRecordSchema });
export const FederationListResultSchema = z.strictObject({
  result: z.strictObject({
    nodes: z.array(FederationNodeSchema),
    graph: z.array(FederationGraphRecordSchema),
  }),
});
export const FederationNodeRowsSchema = z.array(z.strictObject({ record: FederationNodeSchema }));
export const FederationGraphRowsSchema = z.array(
  z.strictObject({ record: FederationGraphRecordSchema }),
);
export const FederationReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const FederationOperationSchemas = {
  [FederationOperations.join]: {
    toolName: FederationTools[FederationOperations.join],
    input: FederationJoinSchema,
    output: FederationNodeResultSchema,
  },
  [FederationOperations.succeed]: {
    toolName: FederationTools[FederationOperations.succeed],
    input: FederationSucceedSchema,
    output: FederationNodeResultSchema,
  },
  [FederationOperations.linkState]: {
    toolName: FederationTools[FederationOperations.linkState],
    input: FederationLinkStateSchema,
    output: FederationNodeResultSchema,
  },
  [FederationOperations.sync]: {
    toolName: FederationTools[FederationOperations.sync],
    input: FederationSyncSchema,
    output: FederationGraphResultSchema,
  },
  [FederationOperations.retract]: {
    toolName: FederationTools[FederationOperations.retract],
    input: FederationRetractSchema,
    output: FederationGraphResultSchema,
  },
  [FederationOperations.list]: {
    toolName: FederationTools[FederationOperations.list],
    input: FederationListSchema,
    output: FederationListResultSchema,
  },
  [FederationOperations.replicate]: {
    toolName: FederationTools[FederationOperations.replicate],
    input: FederationReplicateSchema,
    output: FederationReplicateResultSchema,
  },
} as const;
