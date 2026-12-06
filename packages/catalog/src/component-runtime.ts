import {
  CatalogSql,
  Component,
  ComponentJobState,
  ComponentRecoveryAction,
  ComponentRuntimeLimits,
  ComponentRuntimeOperations,
  ComponentRuntimeSql,
  ErrorCode,
  Text,
} from "@titan/constants";
import { CatalogMessages, ComponentRuntimeMessages } from "@titan/messages";
import {
  type CatalogContent,
  type CatalogRecord,
  ComponentCircuitRowsSchema,
  ComponentDiscoverInputSchema,
  type ComponentDiscovery,
  ComponentDiscoverySchema,
  type ComponentDispatcher,
  ComponentInvokeInputSchema,
  type ComponentJobRecord,
  ComponentJobRecordSchema,
  ComponentJobRowsSchema,
  ComponentJobsInputSchema,
  ComponentRecoverInputSchema,
  ComponentReplayRowsSchema,
  type Database,
  type Identity,
  ImportEntryRowsSchema,
  type LegacyImportApplyData,
  LegacyImportApplyResultDataSchema,
  LegacyImportInputSchema,
  type LegacyImportPreviewData,
  LegacyImportPreviewResultDataSchema,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class ComponentRuntimeStore {
  constructor(private readonly database: Database) {}

  async discover(
    caller: Identity,
    input: unknown,
    loadRecord: (caller: Identity, id: string, revision: number) => Promise<CatalogRecord>,
  ): Promise<ComponentDiscovery> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ComponentDiscoverInputSchema.parse(input);
    const item = await loadRecord(identity, request.componentId, request.revision);
    if (item.content.kind !== Component.kind)
      throw new CatalogError(ErrorCode.invalid, ComponentRuntimeMessages.notComponent);
    const circuit = await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadCircuit(transaction, identity.workspaceId, item.id);
    });
    return ComponentDiscoverySchema.parse({
      componentId: item.id,
      revision: item.revision,
      connectionType: item.content.connection.type,
      circuitOpen: circuit.opened,
      consecutiveFailures: circuit.failures,
      routes: item.content.routes,
      settingsCount: item.content.settings.length,
      redactedSecretCount: item.content.settings.filter((entry) => entry.secretRef !== null).length,
    });
  }

  async invoke(
    caller: Identity,
    input: unknown,
    loadRecord: (caller: Identity, id: string, revision: number) => Promise<CatalogRecord>,
    dispatch: ComponentDispatcher,
  ): Promise<ComponentJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ComponentInvokeInputSchema.parse(input);
    const previous = await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      return replay(
        transaction,
        identity,
        ComponentRuntimeOperations.invoke,
        request.requestKey,
        request,
      );
    });
    if (previous !== null) return ComponentJobRecordSchema.parse(previous);
    const item = await loadRecord(identity, request.componentId, request.revision);
    if (item.content.kind !== Component.kind)
      throw new CatalogError(ErrorCode.invalid, ComponentRuntimeMessages.notComponent);
    if (!item.content.routes.some((route) => route.key === request.routeKey))
      throw new CatalogError(ErrorCode.invalid, ComponentRuntimeMessages.unknownRoute);
    const circuit = await this.database.begin(async (transaction) =>
      loadCircuit(transaction, identity.workspaceId, item.id),
    );
    if (circuit.opened)
      throw new CatalogError(ErrorCode.conflict, ComponentRuntimeMessages.circuitOpen);
    const conn = item.content.connection;
    const outcome = request.simulateLostReply
      ? {
          state: ComponentJobState.uncertain,
          output: null,
          error: ComponentRuntimeMessages.lostReply,
        }
      : await dispatch(
          conn.type,
          conn.endpoint,
          conn.language,
          conn.code,
          request.routeKey,
          request.payload,
          conn.timeoutMs,
        );
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const rechecked = await replay(
        transaction,
        identity,
        ComponentRuntimeOperations.invoke,
        request.requestKey,
        request,
      );
      if (rechecked !== null) return ComponentJobRecordSchema.parse(rechecked);
      await updateCircuit(transaction, identity.workspaceId, item.id, outcome.state);
      const job = ComponentJobRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        componentId: item.id,
        componentRevision: item.revision,
        actorId: identity.identityId,
        revision: 1,
        routeKey: request.routeKey,
        effectKey: crypto.randomUUID(),
        attempts: 1,
        state: outcome.state,
        output: outcome.output,
        error: outcome.error,
        time: Date.now(),
      });
      await transaction.unsafe(ComponentRuntimeSql.jobCreate, [
        identity.workspaceId,
        job.id,
        job.componentId,
        job.componentRevision,
        identity.identityId,
        job.state,
        job,
      ]);
      await saveRequest(
        transaction,
        identity,
        ComponentRuntimeOperations.invoke,
        request.requestKey,
        request,
        job,
      );
      return job;
    });
  }

  async recover(caller: Identity, input: unknown): Promise<ComponentJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ComponentRecoverInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ComponentRuntimeOperations.recover,
        request.requestKey,
        request,
      );
      if (previous !== null) return ComponentJobRecordSchema.parse(previous);
      const current = await loadJob(transaction, identity, request.jobId);
      if (current.actorId !== identity.identityId)
        throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
      if (current.revision !== request.expectedRevision) conflict();
      const updated = await applyRecovery(transaction, identity, current, request);
      await transaction.unsafe(ComponentRuntimeSql.jobUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.state,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        ComponentRuntimeOperations.recover,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async jobs(caller: Identity, input: unknown): Promise<ComponentJobRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ComponentJobsInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return ComponentJobRowsSchema.parse(
        await transaction.unsafe(ComponentRuntimeSql.jobList, [
          identity.workspaceId,
          identity.identityId,
          request.componentId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async importPreview(caller: Identity, input: unknown): Promise<LegacyImportPreviewData> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = LegacyImportInputSchema.parse(input);
    const duplicateKeys = findDuplicateKeys(request.entries.map((entry) => entry.entryKey));
    const existing = await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return ImportEntryRowsSchema.parse(
        await transaction.unsafe(ComponentRuntimeSql.importRead, [
          identity.workspaceId,
          request.batchKey,
        ]),
      );
    });
    const importedKeys = new Set(existing.map((entry) => entry.entryKey));
    const alreadyImported = request.entries.filter((entry) =>
      importedKeys.has(entry.entryKey),
    ).length;
    return LegacyImportPreviewResultDataSchema.parse({
      batchKey: request.batchKey,
      storageVersion: request.storageVersion,
      compatible: request.storageVersion <= ComponentRuntimeLimits.supportedStorageVersion,
      totalEntries: request.entries.length,
      alreadyImported,
      pendingImport: request.entries.length - alreadyImported,
      duplicateKeys,
    });
  }

  async importApply(
    caller: Identity,
    input: unknown,
    createCatalog: (
      caller: Identity,
      requestKey: string,
      content: CatalogContent,
    ) => Promise<CatalogRecord>,
  ): Promise<LegacyImportApplyData> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = LegacyImportInputSchema.parse(input);
    if (request.storageVersion > ComponentRuntimeLimits.supportedStorageVersion)
      throw new CatalogError(ErrorCode.conflict, ComponentRuntimeMessages.incompatibleStorage);
    if (findDuplicateKeys(request.entries.map((entry) => entry.entryKey)).length > 0)
      throw new CatalogError(ErrorCode.invalid, ComponentRuntimeMessages.duplicateImportKey);
    const existing = await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      return ImportEntryRowsSchema.parse(
        await transaction.unsafe(ComponentRuntimeSql.importRead, [
          identity.workspaceId,
          request.batchKey,
        ]),
      );
    });
    const existingByKey = new Map(existing.map((row) => [row.entryKey, row.catalogId]));
    let importedCount = 0;
    let skippedCount = 0;
    const catalogIds: string[] = [];
    for (const entry of request.entries) {
      const priorId = existingByKey.get(entry.entryKey);
      if (priorId) {
        skippedCount++;
        catalogIds.push(priorId);
        continue;
      }
      const key = [request.batchKey, entry.entryKey].join(Text.colon);
      const record = await createCatalog(identity, key, entry.content);
      await this.database.begin(async (transaction) => {
        await transaction.unsafe(ComponentRuntimeSql.importSave, [
          identity.workspaceId,
          request.batchKey,
          entry.entryKey,
          record.id,
        ]);
      });
      importedCount++;
      catalogIds.push(record.id);
    }
    return LegacyImportApplyResultDataSchema.parse({
      batchKey: request.batchKey,
      importedCount,
      skippedCount,
      catalogIds,
    });
  }
}

async function applyRecovery(
  transaction: Transaction,
  identity: Identity,
  current: ComponentJobRecord,
  request: ReturnType<typeof ComponentRecoverInputSchema.parse>,
): Promise<ComponentJobRecord> {
  if (request.action === ComponentRecoveryAction.resetCircuit) {
    await transaction.unsafe(ComponentRuntimeSql.circuitUpsert, [
      identity.workspaceId,
      current.componentId,
      0,
      false,
    ]);
    return ComponentJobRecordSchema.parse({ ...current, revision: current.revision + 1 });
  }
  if (request.action === ComponentRecoveryAction.cancel) {
    return ComponentJobRecordSchema.parse({
      ...current,
      revision: current.revision + 1,
      state: ComponentJobState.cancelled,
    });
  }
  if (request.action === ComponentRecoveryAction.reconcile) {
    if (current.state !== ComponentJobState.uncertain)
      throw new CatalogError(ErrorCode.conflict, ComponentRuntimeMessages.retryLimitReached);
    return ComponentJobRecordSchema.parse({
      ...current,
      revision: current.revision + 1,
      state: ComponentJobState.completed,
      output: request.reconciledOutput ?? current.output,
      error: null,
    });
  }
  if (
    current.state !== ComponentJobState.failed ||
    current.attempts >= ComponentRuntimeLimits.maxRetries
  )
    throw new CatalogError(ErrorCode.conflict, ComponentRuntimeMessages.retryLimitReached);
  return ComponentJobRecordSchema.parse({
    ...current,
    revision: current.revision + 1,
    attempts: current.attempts + 1,
    state: ComponentJobState.completed,
    output: request.reconciledOutput ?? current.output,
    error: null,
  });
}

function findDuplicateKeys(keys: readonly string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const key of keys) {
    if (seen.has(key)) duplicates.add(key);
    seen.add(key);
  }
  return [...duplicates];
}

async function loadCircuit(transaction: Transaction, workspaceId: string, componentId: string) {
  const row = ComponentCircuitRowsSchema.parse(
    await transaction.unsafe(ComponentRuntimeSql.circuitRead, [workspaceId, componentId]),
  )[0];
  return row ?? { failures: 0, opened: false };
}

async function updateCircuit(
  transaction: Transaction,
  workspaceId: string,
  componentId: string,
  state: string,
): Promise<void> {
  const current = await loadCircuit(transaction, workspaceId, componentId);
  const failures = state === ComponentJobState.failed ? current.failures + 1 : 0;
  const opened = failures >= ComponentRuntimeLimits.circuitThreshold;
  await transaction.unsafe(ComponentRuntimeSql.circuitUpsert, [
    workspaceId,
    componentId,
    failures,
    opened,
  ]);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadJob(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<ComponentJobRecord> {
  const record = ComponentJobRowsSchema.parse(
    await transaction.unsafe(ComponentRuntimeSql.jobRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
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
    [
      ComponentRuntimeLimits.view,
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ].join(Text.colon),
  ]);
  const previous = ComponentReplayRowsSchema.parse(
    await transaction.unsafe(ComponentRuntimeSql.replay, [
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
  await transaction.unsafe(ComponentRuntimeSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
