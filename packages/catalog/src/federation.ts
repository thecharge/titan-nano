import {
  CatalogSql,
  ErrorCode,
  FederationLimits,
  FederationLinkState,
  FederationOperations,
  FederationSql,
  GraphVisibility,
  Text,
} from "@titan/constants";
import { CatalogMessages, FederationMessages } from "@titan/messages";
import {
  type Database,
  type FederationGraphRecord,
  FederationGraphRecordSchema,
  FederationGraphRowsSchema,
  FederationJoinSchema,
  FederationLinkStateSchema,
  FederationListSchema,
  type FederationNode,
  FederationNodeRowsSchema,
  FederationNodeSchema,
  FederationReplayRowsSchema,
  FederationRetractSchema,
  FederationSucceedSchema,
  FederationSyncSchema,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class FederationStore {
  constructor(private readonly database: Database) {}

  async join(caller: Identity, input: unknown): Promise<FederationNode> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = FederationJoinSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        FederationOperations.join,
        request.requestKey,
        request,
      );
      if (previous !== null) return FederationNodeSchema.parse(previous);
      if (request.protocolVersion !== FederationLimits.protocolVersion)
        throw new CatalogError(ErrorCode.conflict, FederationMessages.incompatibleProtocol);
      let term = 1;
      if (request.parentNodeId !== null) {
        const parent = await loadNode(transaction, identity, request.parentNodeId);
        if (parent.orgId !== request.orgId || parent.linkState !== FederationLinkState.connected)
          throw new CatalogError(ErrorCode.conflict, FederationMessages.hierarchyConflict);
        term = parent.coordinatorTerm;
      }
      const node = FederationNodeSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        orgId: request.orgId,
        name: request.name,
        mode: request.mode,
        parentNodeId: request.parentNodeId,
        protocolVersion: request.protocolVersion,
        linkState: FederationLinkState.connected,
        coordinatorTerm: term,
        isCoordinator: request.isCoordinator,
        activeWorkCount: request.activeWorkCount,
      });
      await transaction.unsafe(FederationSql.nodeCreate, [
        identity.workspaceId,
        node.id,
        node.orgId,
        identity.identityId,
        node.linkState,
        node.coordinatorTerm,
        node,
      ]);
      await saveRequest(
        transaction,
        identity,
        FederationOperations.join,
        request.requestKey,
        request,
        node,
      );
      return node;
    });
  }

  async succeed(caller: Identity, input: unknown): Promise<FederationNode> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = FederationSucceedSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        FederationOperations.succeed,
        request.requestKey,
        request,
      );
      if (previous !== null) return FederationNodeSchema.parse(previous);
      const node = await loadNode(transaction, identity, request.nodeId);
      if (node.revision !== request.expectedRevision) conflict();
      if (node.linkState !== FederationLinkState.connected)
        throw new CatalogError(ErrorCode.denied, FederationMessages.linkRevoked);
      if (request.newTerm <= node.coordinatorTerm)
        throw new CatalogError(ErrorCode.conflict, FederationMessages.staleTerm);
      const updated = FederationNodeSchema.parse({
        ...node,
        revision: node.revision + 1,
        coordinatorTerm: request.newTerm,
        isCoordinator: true,
      });
      await saveNode(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        FederationOperations.succeed,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async setLinkState(caller: Identity, input: unknown): Promise<FederationNode> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = FederationLinkStateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        FederationOperations.linkState,
        request.requestKey,
        request,
      );
      if (previous !== null) return FederationNodeSchema.parse(previous);
      const node = await loadNode(transaction, identity, request.nodeId);
      if (node.revision !== request.expectedRevision) conflict();
      if (
        request.linkState === FederationLinkState.departed &&
        node.activeWorkCount > 0 &&
        !request.forceLeave
      )
        throw new CatalogError(ErrorCode.conflict, FederationMessages.activeWorkLeave);
      const updated = FederationNodeSchema.parse({
        ...node,
        revision: node.revision + 1,
        linkState: request.linkState,
      });
      await saveNode(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        FederationOperations.linkState,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async sync(caller: Identity, input: unknown): Promise<FederationGraphRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = FederationSyncSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        FederationOperations.sync,
        request.requestKey,
        request,
      );
      if (previous !== null) return FederationGraphRecordSchema.parse(previous);
      const node = await loadNode(transaction, identity, request.nodeId);
      checkSyncGuards(node, request);
      const record =
        request.graphId === null
          ? await createGraph(transaction, identity, node, request)
          : await updateGraph(transaction, identity, node, request);
      await saveRequest(
        transaction,
        identity,
        FederationOperations.sync,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async retract(caller: Identity, input: unknown): Promise<FederationGraphRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = FederationRetractSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        FederationOperations.retract,
        request.requestKey,
        request,
      );
      if (previous !== null) return FederationGraphRecordSchema.parse(previous);
      const current = await loadGraph(transaction, identity, request.graphId);
      if (current.revision !== request.expectedRevision) conflict();
      if (request.coordinatorTerm < current.coordinatorTerm)
        throw new CatalogError(ErrorCode.conflict, FederationMessages.staleTerm);
      const updated = FederationGraphRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        coordinatorTerm: request.coordinatorTerm,
        retracted: true,
      });
      await transaction.unsafe(FederationSql.graphUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.retracted,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        FederationOperations.retract,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async list(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = FederationListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const nodes = FederationNodeRowsSchema.parse(
        await transaction.unsafe(FederationSql.nodeList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
      const graph = FederationGraphRowsSchema.parse(
        await transaction.unsafe(FederationSql.graphList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
      return { nodes, graph };
    });
  }
}

function checkSyncGuards(
  node: FederationNode,
  request: ReturnType<typeof FederationSyncSchema.parse>,
): void {
  if (node.linkState !== FederationLinkState.connected)
    throw new CatalogError(ErrorCode.denied, FederationMessages.linkRevoked);
  if (request.coordinatorTerm < node.coordinatorTerm)
    throw new CatalogError(ErrorCode.conflict, FederationMessages.staleTerm);
  if (request.visibility === GraphVisibility.private && request.requestedByParent)
    throw new CatalogError(ErrorCode.denied, FederationMessages.privateBoundary);
  if (request.visibility === GraphVisibility.shared && request.privateDependencies.length > 0)
    throw new CatalogError(ErrorCode.denied, FederationMessages.privateBoundary);
  if (request.visibility === GraphVisibility.shared && !request.quorumAvailable)
    throw new CatalogError(ErrorCode.conflict, FederationMessages.quorumRequired);
}

async function createGraph(
  transaction: Transaction,
  identity: Identity,
  node: FederationNode,
  request: ReturnType<typeof FederationSyncSchema.parse>,
): Promise<FederationGraphRecord> {
  const record = FederationGraphRecordSchema.parse({
    id: crypto.randomUUID(),
    workspaceId: identity.workspaceId,
    originNodeId: node.id,
    revision: 1,
    title: request.title,
    visibility: request.visibility,
    coordinatorTerm: request.coordinatorTerm,
    cursor: request.cursor,
    retracted: false,
    privateDependencies: request.privateDependencies,
  });
  await transaction.unsafe(FederationSql.graphCreate, [
    identity.workspaceId,
    record.id,
    record.originNodeId,
    record.retracted,
    record,
  ]);
  return record;
}

async function updateGraph(
  transaction: Transaction,
  identity: Identity,
  node: FederationNode,
  request: ReturnType<typeof FederationSyncSchema.parse>,
): Promise<FederationGraphRecord> {
  const current = await loadGraph(transaction, identity, request.graphId ?? node.id);
  if (current.retracted || current.revision !== request.expectedRevision) conflict();
  if (request.coordinatorTerm < current.coordinatorTerm)
    throw new CatalogError(ErrorCode.conflict, FederationMessages.staleTerm);
  const updated = FederationGraphRecordSchema.parse({
    ...current,
    revision: current.revision + 1,
    title: request.title,
    coordinatorTerm: request.coordinatorTerm,
    cursor: request.cursor,
  });
  await transaction.unsafe(FederationSql.graphUpdate, [
    identity.workspaceId,
    updated.id,
    updated.revision,
    updated.retracted,
    updated,
  ]);
  return updated;
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadNode(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<FederationNode> {
  const record = FederationNodeRowsSchema.parse(
    await transaction.unsafe(FederationSql.nodeRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, FederationMessages.missing);
  return record;
}

async function saveNode(
  transaction: Transaction,
  identity: Identity,
  node: FederationNode,
): Promise<void> {
  await transaction.unsafe(FederationSql.nodeUpdate, [
    identity.workspaceId,
    node.id,
    node.revision,
    node.linkState,
    node.coordinatorTerm,
    node,
  ]);
}

async function loadGraph(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<FederationGraphRecord> {
  const record = FederationGraphRowsSchema.parse(
    await transaction.unsafe(FederationSql.graphRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, FederationMessages.missing);
  return record;
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<unknown> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [FederationLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = FederationReplayRowsSchema.parse(
    await transaction.unsafe(FederationSql.replay, [
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ]),
  )[0];
  if (!previous) return null;
  if (previous.digest !== digest(request)) conflict();
  return previous.response;
}

async function saveRequest(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
  response: unknown,
): Promise<void> {
  await transaction.unsafe(FederationSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
