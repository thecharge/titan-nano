import {
  AsyncOpState,
  CatalogSql,
  ErrorCode,
  PlatformLimits,
  PlatformOperations,
  PlatformSql,
  StarterState,
  TerminalAsyncOpStates,
  Text,
} from "@titan/constants";
import { CatalogMessages, PlatformMessages } from "@titan/messages";
import {
  type AsyncOperationRecord,
  AsyncOperationRecordSchema,
  AsyncOperationRowsSchema,
  AsyncOperationStartSchema,
  AsyncOperationStatusSchema,
  AsyncOperationUpdateSchema,
  type Database,
  type Identity,
  PlatformReplayRowsSchema,
  RequestIdentitySchema,
  StarterEditSchema,
  StarterListSchema,
  type StarterManifestRecord,
  StarterManifestRecordSchema,
  StarterManifestRowsSchema,
  StarterRemoveSchema,
  StarterResetSchema,
  type StarterSyncInput,
  StarterSyncSchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class PlatformStore {
  constructor(private readonly database: Database) {}

  async operationStart(caller: Identity, input: unknown): Promise<AsyncOperationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AsyncOperationStartSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        PlatformOperations.operationStart,
        request.requestKey,
        request,
      );
      if (previous !== null) return AsyncOperationRecordSchema.parse(previous);
      const record = AsyncOperationRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        operationType: request.operationType,
        title: request.title,
        state: AsyncOpState.queued,
        progressPercent: 0,
        summary: request.summary,
        resultRef: null,
        reconnectSupported: true,
        requiresMcpTasksExtension: false,
      });
      await saveOp(transaction, identity, record);
      await saveRequest(
        transaction,
        identity,
        PlatformOperations.operationStart,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async operationUpdate(caller: Identity, input: unknown): Promise<AsyncOperationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AsyncOperationUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        PlatformOperations.operationUpdate,
        request.requestKey,
        request,
      );
      if (previous !== null) return AsyncOperationRecordSchema.parse(previous);
      const current = await loadOp(transaction, identity, request.operationId);
      if (current.revision !== request.expectedRevision) conflict();
      if (TerminalAsyncOpStates.has(current.state))
        throw new CatalogError(ErrorCode.conflict, PlatformMessages.terminalState);
      const updated = AsyncOperationRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: request.state,
        progressPercent: request.progressPercent,
        summary: request.summary,
        resultRef: request.resultRef ?? current.resultRef,
      });
      await saveOp(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        PlatformOperations.operationUpdate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async operationStatus(caller: Identity, input: unknown): Promise<AsyncOperationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AsyncOperationStatusSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const record = await loadOp(transaction, identity, request.operationId);
      if (record.ownerId !== identity.identityId)
        throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
      return record;
    });
  }

  async starterSync(caller: Identity, input: unknown): Promise<StarterManifestRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = StarterSyncSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        PlatformOperations.starterSync,
        request.requestKey,
        request,
      );
      if (previous !== null) return StarterManifestRecordSchema.parse(previous);
      const existing = await maybeLoadStarter(transaction, identity, request.starterKey);
      const record = buildSyncedStarter(identity.workspaceId, existing, request);
      if (!existing || record.revision !== existing.revision)
        await saveStarter(transaction, identity, record);
      await saveRequest(
        transaction,
        identity,
        PlatformOperations.starterSync,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async starterEdit(caller: Identity, input: unknown): Promise<StarterManifestRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = StarterEditSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        PlatformOperations.starterEdit,
        request.requestKey,
        request,
      );
      if (previous !== null) return StarterManifestRecordSchema.parse(previous);
      const current = await loadStarter(transaction, identity, request.starterKey);
      if (current.revision !== request.expectedRevision) conflict();
      if (current.state === StarterState.removed)
        throw new CatalogError(ErrorCode.conflict, PlatformMessages.removedStarter);
      const updated = StarterManifestRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        activeBody: request.body,
        customized: true,
        preservedUserEdit: false,
      });
      await saveStarter(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        PlatformOperations.starterEdit,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async starterRemove(caller: Identity, input: unknown): Promise<StarterManifestRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = StarterRemoveSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        PlatformOperations.starterRemove,
        request.requestKey,
        request,
      );
      if (previous !== null) return StarterManifestRecordSchema.parse(previous);
      const current = await loadStarter(transaction, identity, request.starterKey);
      if (current.revision !== request.expectedRevision) conflict();
      const updated = StarterManifestRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: StarterState.removed,
      });
      await saveStarter(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        PlatformOperations.starterRemove,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async starterReset(caller: Identity, input: unknown): Promise<StarterManifestRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = StarterResetSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        PlatformOperations.starterReset,
        request.requestKey,
        request,
      );
      if (previous !== null) return StarterManifestRecordSchema.parse(previous);
      if (!request.confirmReset)
        throw new CatalogError(ErrorCode.conflict, PlatformMessages.resetConfirmRequired);
      const current = await loadStarter(transaction, identity, request.starterKey);
      if (current.revision !== request.expectedRevision) conflict();
      const updated = StarterManifestRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        installedVersion: current.availableVersion,
        activeBody: current.canonicalBody,
        customized: false,
        preservedUserEdit: false,
        state: StarterState.installed,
      });
      await saveStarter(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        PlatformOperations.starterReset,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async starterList(caller: Identity, input: unknown): Promise<readonly StarterManifestRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = StarterListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return StarterManifestRowsSchema.parse(
        await transaction.unsafe(PlatformSql.starterList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
    });
  }
}

function buildSyncedStarter(
  workspaceId: string,
  existing: StarterManifestRecord | null,
  request: StarterSyncInput,
): StarterManifestRecord {
  if (!existing) {
    return StarterManifestRecordSchema.parse({
      workspaceId,
      starterKey: request.starterKey,
      revision: 1,
      installedVersion: request.version,
      availableVersion: request.version,
      title: request.title,
      canonicalBody: request.body,
      activeBody: request.body,
      customized: false,
      preservedUserEdit: false,
      state: StarterState.installed,
    });
  }
  if (request.version <= existing.availableVersion) return existing;
  if (existing.state === StarterState.removed) {
    return StarterManifestRecordSchema.parse({
      ...existing,
      revision: existing.revision + 1,
      availableVersion: request.version,
      title: request.title,
      canonicalBody: request.body,
    });
  }
  return StarterManifestRecordSchema.parse({
    ...existing,
    revision: existing.revision + 1,
    installedVersion: existing.customized ? existing.installedVersion : request.version,
    availableVersion: request.version,
    title: request.title,
    canonicalBody: request.body,
    activeBody: existing.customized ? existing.activeBody : request.body,
    preservedUserEdit: existing.customized,
    state: StarterState.installed,
  });
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadOp(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<AsyncOperationRecord> {
  const record = AsyncOperationRowsSchema.parse(
    await transaction.unsafe(PlatformSql.opRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, PlatformMessages.missing);
  return record;
}

async function saveOp(
  transaction: Transaction,
  identity: Identity,
  record: AsyncOperationRecord,
): Promise<void> {
  await transaction.unsafe(PlatformSql.opUpsert, [
    identity.workspaceId,
    record.id,
    record.revision,
    record.state,
    record,
  ]);
}

async function maybeLoadStarter(
  transaction: Transaction,
  identity: Identity,
  key: string,
): Promise<StarterManifestRecord | null> {
  return (
    StarterManifestRowsSchema.parse(
      await transaction.unsafe(PlatformSql.starterRead, [identity.workspaceId, key]),
    )[0]?.record ?? null
  );
}

async function loadStarter(
  transaction: Transaction,
  identity: Identity,
  key: string,
): Promise<StarterManifestRecord> {
  const record = await maybeLoadStarter(transaction, identity, key);
  if (!record) throw new CatalogError(ErrorCode.missing, PlatformMessages.missing);
  return record;
}

async function saveStarter(
  transaction: Transaction,
  identity: Identity,
  record: StarterManifestRecord,
): Promise<void> {
  await transaction.unsafe(PlatformSql.starterUpsert, [
    identity.workspaceId,
    record.starterKey,
    record.revision,
    record.state,
    record,
  ]);
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<unknown> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [PlatformLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = PlatformReplayRowsSchema.parse(
    await transaction.unsafe(PlatformSql.replay, [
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
  await transaction.unsafe(PlatformSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
