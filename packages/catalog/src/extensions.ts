import {
  CatalogSql,
  ErrorCode,
  ExtensionLimits,
  ExtensionOperations,
  ExtensionSql,
  ExtensionState,
  Text,
} from "@titan/constants";
import { CatalogMessages, ExtensionMessages } from "@titan/messages";
import {
  type Database,
  type ExtensionEventReceipt,
  ExtensionEventReceiptSchema,
  ExtensionEventRowsSchema,
  ExtensionIngressSchema,
  ExtensionInstallSchema,
  ExtensionListSchema,
  ExtensionReadSchema,
  type ExtensionRecord,
  ExtensionRecordSchema,
  ExtensionRemoveSchema,
  ExtensionReplayRowsSchema,
  ExtensionRowsSchema,
  ExtensionUpdateSchema,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class ExtensionStore {
  constructor(private readonly database: Database) {}

  async install(caller: Identity, input: unknown): Promise<ExtensionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExtensionInstallSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExtensionOperations.install,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExtensionRecordSchema.parse(previous);
      checkManifestPolicy(request.coreApiVersion, request.capabilities);
      const existing = ExtensionRowsSchema.parse(
        await transaction.unsafe(ExtensionSql.allActive, [identity.workspaceId]),
      ).map((row) => row.record);
      checkCollisionsAndDeps(existing, request.namespace, request.operations, request.dependencies);
      const record = ExtensionRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        activeVersion: request.version,
        namespace: request.namespace,
        coreApiVersion: request.coreApiVersion,
        provider: request.provider,
        state: ExtensionState.active,
        capabilities: [...new Set(request.capabilities)],
        operations: [...new Set(request.operations)],
        dependencies: [...new Set(request.dependencies)],
      });
      await transaction.unsafe(ExtensionSql.create, [
        identity.workspaceId,
        record.id,
        record.namespace,
        identity.identityId,
        record.state,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        ExtensionOperations.install,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async update(caller: Identity, input: unknown): Promise<ExtensionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExtensionUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExtensionOperations.update,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExtensionRecordSchema.parse(previous);
      const current = await loadExtension(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision || current.state === ExtensionState.removed)
        conflict();
      checkManifestPolicy(request.coreApiVersion, request.capabilities);
      const expanded = request.capabilities.some((cap) => !current.capabilities.includes(cap));
      if (expanded && !request.privilegesApproved)
        throw new CatalogError(ErrorCode.denied, ExtensionMessages.privilegeApprovalRequired);
      const updated = ExtensionRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        activeVersion: request.version,
        coreApiVersion: request.coreApiVersion,
        capabilities: [...new Set(request.capabilities)],
        operations: [...new Set(request.operations)],
      });
      await transaction.unsafe(ExtensionSql.update, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.state,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        ExtensionOperations.update,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async remove(caller: Identity, input: unknown): Promise<ExtensionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExtensionRemoveSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExtensionOperations.remove,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExtensionRecordSchema.parse(previous);
      const current = await loadExtension(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision || current.state === ExtensionState.removed)
        conflict();
      const active = ExtensionRowsSchema.parse(
        await transaction.unsafe(ExtensionSql.allActive, [identity.workspaceId]),
      ).map((row) => row.record);
      if (
        active.some(
          (item) => item.id !== current.id && item.dependencies.includes(current.namespace),
        )
      )
        throw new CatalogError(ErrorCode.conflict, ExtensionMessages.dependedOn);
      const updated = ExtensionRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: ExtensionState.removed,
      });
      await transaction.unsafe(ExtensionSql.update, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.state,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        ExtensionOperations.remove,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async ingress(caller: Identity, input: unknown): Promise<ExtensionEventReceipt> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExtensionIngressSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const ext = await loadExtension(transaction, identity, request.extensionId);
      if (ext.state !== ExtensionState.active) conflict();
      const payloadDigest = digest(request);
      const existing = ExtensionEventRowsSchema.parse(
        await transaction.unsafe(ExtensionSql.eventRead, [
          identity.workspaceId,
          ext.id,
          request.deliveryId,
        ]),
      )[0];
      if (existing) {
        if (existing.digest !== payloadDigest) conflict();
        return existing.receipt;
      }
      if (
        request.signature !== request.expectedSignature ||
        request.mappedActorId === null ||
        request.originIsTitan ||
        request.hopCount > ExtensionLimits.maxHops
      )
        throw new CatalogError(ErrorCode.denied, ExtensionMessages.forgedIngress);
      const receipt = ExtensionEventReceiptSchema.parse({
        extensionId: ext.id,
        provider: ext.provider,
        deliveryId: request.deliveryId,
        mappedActorId: request.mappedActorId,
        action: request.action,
        writeBackUncertain: request.writeBackUncertain,
        admitted: true,
      });
      await transaction.unsafe(ExtensionSql.eventSave, [
        identity.workspaceId,
        ext.id,
        request.deliveryId,
        payloadDigest,
        receipt,
      ]);
      return receipt;
    });
  }

  async read(caller: Identity, input: unknown): Promise<ExtensionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExtensionReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadExtension(transaction, identity, request.id);
    });
  }

  async list(caller: Identity, input: unknown): Promise<ExtensionRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExtensionListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return ExtensionRowsSchema.parse(
        await transaction.unsafe(ExtensionSql.list, [
          identity.workspaceId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }
}

function checkManifestPolicy(coreApiVersion: number, capabilities: readonly string[]): void {
  if (coreApiVersion !== ExtensionLimits.coreApiVersion)
    throw new CatalogError(ErrorCode.conflict, ExtensionMessages.incompatible);
  if (capabilities.some((cap) => ExtensionLimits.forbiddenCapabilities.includes(cap)))
    throw new CatalogError(ErrorCode.denied, ExtensionMessages.forbiddenCapability);
}

function checkCollisionsAndDeps(
  existing: readonly ExtensionRecord[],
  namespace: string,
  operations: readonly string[],
  dependencies: readonly string[],
): void {
  const namespaces = new Set(existing.map((entry) => entry.namespace));
  const usedOps = new Set(existing.flatMap((entry) => entry.operations));
  if (namespaces.has(namespace) || operations.some((op) => usedOps.has(op)))
    throw new CatalogError(ErrorCode.conflict, ExtensionMessages.incompatible);
  if (dependencies.some((dep) => !namespaces.has(dep)))
    throw new CatalogError(ErrorCode.conflict, ExtensionMessages.incompatible);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadExtension(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<ExtensionRecord> {
  const record = ExtensionRowsSchema.parse(
    await transaction.unsafe(ExtensionSql.read, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, ExtensionMessages.missing);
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
    [ExtensionLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = ExtensionReplayRowsSchema.parse(
    await transaction.unsafe(ExtensionSql.replay, [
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
  await transaction.unsafe(ExtensionSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
