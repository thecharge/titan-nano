import {
  BacklogState,
  CatalogSql,
  ErrorCode,
  IncidentState,
  Limits,
  PublicationState,
  SpecLimits,
  SpecOperations,
  SpecSql,
  SpecState,
  SpecTransitionAction,
  Text,
} from "@titan/constants";
import { CatalogMessages, SpecMessages } from "@titan/messages";
import {
  BacklogCreateSchema,
  BacklogDispatchSchema,
  BacklogListSchema,
  BacklogPrioritizeSchema,
  type BacklogRecord,
  BacklogRecordSchema,
  BacklogRowsSchema,
  type Database,
  type Identity,
  IncidentCreateSchema,
  type IncidentRecord,
  IncidentRecordSchema,
  IncidentRowsSchema,
  ReleasePrepareSchema,
  type ReleaseRecord,
  ReleaseRecordSchema,
  ReleaseRowsSchema,
  RequestIdentitySchema,
  SpecCreateSchema,
  SpecListSchema,
  SpecReadSchema,
  type SpecRecord,
  SpecRecordSchema,
  SpecReplayRowsSchema,
  SpecRowsSchema,
  type SpecTrace,
  SpecTraceSchema,
  SpecTransitionSchema,
  SpecUpdateSchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class SpecStore {
  constructor(private readonly database: Database) {}

  async create(caller: Identity, input: unknown): Promise<SpecRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SpecCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.create,
        request.requestKey,
        request,
      );
      if (previous !== null) return SpecRecordSchema.parse(previous);
      const record = SpecRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        title: request.title,
        summary: request.summary,
        acceptanceCriteria: request.acceptanceCriteria,
        criteriaDigest: digest(request.acceptanceCriteria),
        state: SpecState.draft,
        approvedBy: null,
        approvedRevision: null,
      });
      await transaction.unsafe(SpecSql.create, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record.state,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.create,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async update(caller: Identity, input: unknown): Promise<SpecRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SpecUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.update,
        request.requestKey,
        request,
      );
      if (previous !== null) return SpecRecordSchema.parse(previous);
      const current = await loadSpec(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision || current.state === SpecState.archived)
        conflict();
      const nextDigest = digest(request.acceptanceCriteria);
      const criteriaChanged = nextDigest !== current.criteriaDigest;
      const updated = SpecRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        title: request.title,
        summary: request.summary,
        acceptanceCriteria: request.acceptanceCriteria,
        criteriaDigest: nextDigest,
        state: criteriaChanged ? SpecState.draft : current.state,
        approvedBy: criteriaChanged ? null : current.approvedBy,
        approvedRevision: criteriaChanged ? null : current.approvedRevision,
      });
      await transaction.unsafe(SpecSql.update, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.state,
        updated,
      ]);
      if (criteriaChanged) await markBacklogStale(transaction, identity, updated.id);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.update,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async transition(caller: Identity, input: unknown): Promise<SpecRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SpecTransitionSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.transition,
        request.requestKey,
        request,
      );
      if (previous !== null) return SpecRecordSchema.parse(previous);
      const current = await loadSpec(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision || current.state === SpecState.archived)
        conflict();
      const approved = request.action === SpecTransitionAction.approve;
      const nextState = approved
        ? SpecState.approved
        : request.action === SpecTransitionAction.supersede
          ? SpecState.superseded
          : SpecState.archived;
      const updated = SpecRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: nextState,
        approvedBy: approved ? identity.identityId : current.approvedBy,
        approvedRevision: approved ? current.revision + 1 : current.approvedRevision,
      });
      await transaction.unsafe(SpecSql.update, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.state,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.transition,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async read(caller: Identity, input: unknown): Promise<SpecRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SpecReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadSpec(transaction, identity, request.id);
    });
  }

  async list(caller: Identity, input: unknown): Promise<SpecRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SpecListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return SpecRowsSchema.parse(
        await transaction.unsafe(SpecSql.list, [
          identity.workspaceId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async trace(caller: Identity, input: unknown): Promise<SpecTrace> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SpecReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const spec = await loadSpec(transaction, identity, request.id);
      const backlog = BacklogRowsSchema.parse(
        await transaction.unsafe(SpecSql.backlogList, [identity.workspaceId, spec.id, Limits.page]),
      ).map((row) => row.record);
      const releases = ReleaseRowsSchema.parse(
        await transaction.unsafe(SpecSql.releaseBySpec, [
          identity.workspaceId,
          spec.id,
          Limits.page,
        ]),
      ).map((row) => row.record);
      const incidents = IncidentRowsSchema.parse(
        await transaction.unsafe(SpecSql.incidentBySpec, [
          identity.workspaceId,
          spec.id,
          Limits.page,
        ]),
      ).map((row) => row.record);
      return SpecTraceSchema.parse({ spec, backlog, releases, incidents });
    });
  }

  async createBacklog(caller: Identity, input: unknown): Promise<BacklogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BacklogCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.backlogCreate,
        request.requestKey,
        request,
      );
      if (previous !== null) return BacklogRecordSchema.parse(previous);
      const spec = await loadSpec(transaction, identity, request.specId);
      if (spec.state !== SpecState.approved)
        throw new CatalogError(ErrorCode.conflict, SpecMessages.specNotApproved);
      const record = BacklogRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        specId: spec.id,
        specRevision: spec.revision,
        criteriaDigest: spec.criteriaDigest,
        revision: 1,
        title: request.title,
        rank: request.rank,
        rationale: request.rationale,
        dependencies: [...new Set(request.dependencies)],
        requiresGrant: request.requiresGrant,
        state: BacklogState.queued,
        stale: false,
        audit: [],
      });
      await transaction.unsafe(SpecSql.backlogCreate, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record.rank,
        record.state,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.backlogCreate,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async prioritizeBacklog(caller: Identity, input: unknown): Promise<BacklogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BacklogPrioritizeSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.backlogPrioritize,
        request.requestKey,
        request,
      );
      if (previous !== null) return BacklogRecordSchema.parse(previous);
      const current = await loadBacklog(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision || current.audit.length >= SpecLimits.audit)
        conflict();
      const updated = BacklogRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        rank: request.rank,
        audit: [
          ...current.audit,
          {
            actorId: identity.identityId,
            fromRank: current.rank,
            toRank: request.rank,
            reason: request.reason,
            time: Date.now(),
          },
        ],
      });
      await transaction.unsafe(SpecSql.backlogUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.rank,
        updated.state,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.backlogPrioritize,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async dispatchBacklog(caller: Identity, input: unknown): Promise<BacklogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BacklogDispatchSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.backlogDispatch,
        request.requestKey,
        request,
      );
      if (previous !== null) return BacklogRecordSchema.parse(previous);
      const current = await loadBacklog(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision) conflict();
      const ready = await dependenciesDone(transaction, identity, current.dependencies);
      const blocked = !ready || (current.requiresGrant && !request.grantPresent) || current.stale;
      const nextState = request.complete
        ? BacklogState.done
        : blocked
          ? BacklogState.blocked
          : BacklogState.running;
      if (request.complete && current.state !== BacklogState.running) conflict();
      const updated = BacklogRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: nextState,
      });
      await transaction.unsafe(SpecSql.backlogUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.rank,
        updated.state,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.backlogDispatch,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async listBacklog(caller: Identity, input: unknown): Promise<BacklogRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BacklogListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return BacklogRowsSchema.parse(
        await transaction.unsafe(SpecSql.backlogList, [
          identity.workspaceId,
          request.specId,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async prepareRelease(caller: Identity, input: unknown): Promise<ReleaseRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ReleasePrepareSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.releasePrepare,
        request.requestKey,
        request,
      );
      if (previous !== null) return ReleaseRecordSchema.parse(previous);
      const spec = await loadSpec(transaction, identity, request.specId);
      if (spec.state !== SpecState.approved)
        throw new CatalogError(ErrorCode.conflict, SpecMessages.specNotApproved);
      if (
        !request.testPassed ||
        !request.proofPassed ||
        !request.documentsPassed ||
        !request.challengePassed
      )
        throw new CatalogError(ErrorCode.conflict, SpecMessages.releaseBlocked);
      const record = ReleaseRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        specId: spec.id,
        specRevision: spec.revision,
        sourceDigest: request.sourceDigest,
        testPassed: request.testPassed,
        proofPassed: request.proofPassed,
        documentsPassed: request.documentsPassed,
        challengePassed: request.challengePassed,
        preparedBy: identity.identityId,
        preparedAt: Date.now(),
        publicationState: PublicationState.pendingAuthority,
      });
      await transaction.unsafe(SpecSql.releaseCreate, [
        identity.workspaceId,
        record.id,
        spec.id,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.releasePrepare,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async recordIncident(caller: Identity, input: unknown): Promise<IncidentRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IncidentCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpecOperations.incidentRecord,
        request.requestKey,
        request,
      );
      if (previous !== null) return IncidentRecordSchema.parse(previous);
      const spec = await loadSpec(transaction, identity, request.specId);
      const recovery = BacklogRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        specId: spec.id,
        specRevision: spec.revision,
        criteriaDigest: spec.criteriaDigest,
        revision: 1,
        title: (SpecMessages.recoveryPrefix + request.summary).slice(0, Limits.title),
        rank: SpecLimits.recoveryRank,
        rationale: SpecMessages.recoveryReason,
        dependencies: [],
        requiresGrant: false,
        state: BacklogState.queued,
        stale: false,
        audit: [],
      });
      await transaction.unsafe(SpecSql.backlogCreate, [
        identity.workspaceId,
        recovery.id,
        identity.identityId,
        recovery.rank,
        recovery.state,
        recovery,
      ]);
      const state = !request.outcomeConfirmed
        ? IncidentState.uncertain
        : request.recovered
          ? IncidentState.resolved
          : IncidentState.open;
      const incident = IncidentRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        specId: spec.id,
        summary: request.summary,
        outcomeConfirmed: request.outcomeConfirmed,
        state,
        recoveryTaskId: recovery.id,
        recordedBy: identity.identityId,
        recordedAt: Date.now(),
      });
      await transaction.unsafe(SpecSql.incidentCreate, [
        identity.workspaceId,
        incident.id,
        spec.id,
        incident,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpecOperations.incidentRecord,
        request.requestKey,
        request,
        incident,
      );
      return incident;
    });
  }
}

async function markBacklogStale(
  transaction: Transaction,
  identity: Identity,
  specId: string,
): Promise<void> {
  const items = BacklogRowsSchema.parse(
    await transaction.unsafe(SpecSql.backlogList, [identity.workspaceId, specId, Limits.page]),
  ).map((row) => row.record);
  for (const item of items) {
    const stale = BacklogRecordSchema.parse({ ...item, revision: item.revision + 1, stale: true });
    await transaction.unsafe(SpecSql.backlogUpdate, [
      identity.workspaceId,
      stale.id,
      stale.revision,
      stale.rank,
      stale.state,
      stale,
    ]);
  }
}

async function dependenciesDone(
  transaction: Transaction,
  identity: Identity,
  dependencies: readonly string[],
): Promise<boolean> {
  for (const id of dependencies) {
    const row = BacklogRowsSchema.parse(
      await transaction.unsafe(SpecSql.backlogRead, [identity.workspaceId, id]),
    )[0]?.record;
    if (!row || row.state !== BacklogState.done) return false;
  }
  return true;
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadSpec(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<SpecRecord> {
  const record = SpecRowsSchema.parse(
    await transaction.unsafe(SpecSql.read, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, SpecMessages.missing);
  return record;
}

async function loadBacklog(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<BacklogRecord> {
  const record = BacklogRowsSchema.parse(
    await transaction.unsafe(SpecSql.backlogRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, SpecMessages.missing);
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
    [SpecLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = SpecReplayRowsSchema.parse(
    await transaction.unsafe(SpecSql.replay, [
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
  await transaction.unsafe(SpecSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
