import {
  CampaignControlAction,
  CampaignLimits,
  CampaignOperations,
  CampaignSql,
  CampaignState,
  CatalogSql,
  ErrorCode,
  PublicationState,
  ReservationAction,
  ReservationState,
  Text,
} from "@titan/constants";
import { CampaignMessages, CatalogMessages } from "@titan/messages";
import {
  CampaignApproveSchema,
  CampaignControlSchema,
  CampaignCreateSchema,
  CampaignDecideSchema,
  CampaignListSchema,
  CampaignReadSchema,
  type CampaignRecord,
  CampaignRecordSchema,
  CampaignReplayRowsSchema,
  CampaignReserveSchema,
  CampaignRowsSchema,
  CampaignUpdateSchema,
  type Database,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class CampaignStore {
  constructor(private readonly database: Database) {}

  async create(caller: Identity, input: unknown): Promise<CampaignRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CampaignCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        CampaignOperations.create,
        request.requestKey,
        request,
      );
      if (previous) return previous;
      const record = CampaignRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        briefRevision: 1,
        title: request.title,
        goal: request.goal,
        repository: request.repository,
        acceptanceRules: request.acceptanceRules,
        participants: [...new Set(request.participants)],
        budgetLimit: request.budgetLimit,
        budgetReserved: 0,
        budgetSpent: 0,
        state: CampaignState.draft,
        approvals: [],
        reservations: [],
        decision: null,
      });
      await transaction.unsafe(CampaignSql.create, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record.state,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        CampaignOperations.create,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async update(caller: Identity, input: unknown): Promise<CampaignRecord> {
    const request = CampaignUpdateSchema.parse(input);
    return this.mutate(
      caller,
      CampaignOperations.update,
      request.id,
      request.expectedRevision,
      request.requestKey,
      request,
      (record, identity) => {
        requireOwner(record, identity);
        if (record.state === CampaignState.accepted || record.state === CampaignState.stopped)
          conflict();
        if (request.budgetLimit < record.budgetSpent + record.budgetReserved)
          throw new CatalogError(ErrorCode.conflict, CampaignMessages.budgetExceeded);
        record.goal = request.goal;
        record.acceptanceRules = request.acceptanceRules;
        record.budgetLimit = request.budgetLimit;
        record.briefRevision++;
        record.approvals = [];
        record.state = CampaignState.draft;
      },
    );
  }

  async approve(caller: Identity, input: unknown): Promise<CampaignRecord> {
    const request = CampaignApproveSchema.parse(input);
    return this.mutate(
      caller,
      CampaignOperations.approve,
      request.id,
      request.expectedRevision,
      request.requestKey,
      request,
      (record, identity) => {
        if (record.state === CampaignState.accepted || record.state === CampaignState.stopped)
          conflict();
        if (record.approvals.length >= CampaignLimits.approvals) conflict();
        record.approvals.push({
          actorId: identity.identityId,
          briefRevision: record.briefRevision,
          time: Date.now(),
        });
        if (record.ownerId === identity.identityId) record.state = CampaignState.active;
      },
    );
  }

  async reserve(caller: Identity, input: unknown): Promise<CampaignRecord> {
    const request = CampaignReserveSchema.parse(input);
    return this.mutate(
      caller,
      CampaignOperations.reserve,
      request.id,
      request.expectedRevision,
      request.requestKey,
      request,
      (record, identity) => {
        if (request.action === ReservationAction.reserve) {
          applyReserve(record, identity, request.amount);
          return;
        }
        applyReservationClose(record, request.reservationId, request.action);
      },
    );
  }

  async control(caller: Identity, input: unknown): Promise<CampaignRecord> {
    const request = CampaignControlSchema.parse(input);
    return this.mutate(
      caller,
      CampaignOperations.control,
      request.id,
      request.expectedRevision,
      request.requestKey,
      request,
      (record, identity) => {
        requireOwner(record, identity);
        if (record.state === CampaignState.accepted || record.state === CampaignState.stopped)
          conflict();
        if (request.action === CampaignControlAction.pause) {
          record.state = CampaignState.paused;
          return;
        }
        if (request.action === CampaignControlAction.stop) {
          reconcileReservations(record);
          record.state = CampaignState.stopped;
          return;
        }
        if (record.state !== CampaignState.paused) conflict();
        reconcileReservations(record);
        record.state = CampaignState.active;
      },
    );
  }

  async decide(caller: Identity, input: unknown): Promise<CampaignRecord> {
    const request = CampaignDecideSchema.parse(input);
    return this.mutate(
      caller,
      CampaignOperations.decide,
      request.id,
      request.expectedRevision,
      request.requestKey,
      request,
      (record, identity) => {
        requireOwner(record, identity);
        if (record.state !== CampaignState.active) conflict();
        const independent = request.challengerId !== request.authorId;
        const allPassed = request.checks.every((entry) => entry.passed);
        if (!independent || !allPassed)
          throw new CatalogError(ErrorCode.conflict, CampaignMessages.evidenceRequired);
        record.decision = {
          candidateDigest: request.candidateDigest,
          challengerId: request.challengerId,
          authorId: request.authorId,
          checks: request.checks,
          reason: request.reason,
          decidedBy: identity.identityId,
          decidedAt: Date.now(),
          briefRevision: record.briefRevision,
          publicationState: PublicationState.pendingAuthority,
        };
        record.state = CampaignState.accepted;
      },
    );
  }

  async read(caller: Identity, input: unknown): Promise<CampaignRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CampaignReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadCampaign(transaction, identity, request.id);
    });
  }

  async list(caller: Identity, input: unknown): Promise<CampaignRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CampaignListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return CampaignRowsSchema.parse(
        await transaction.unsafe(CampaignSql.list, [
          identity.workspaceId,
          identity.identityId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  private async mutate(
    caller: Identity,
    operation: string,
    id: string,
    expectedRevision: number,
    requestKey: string,
    request: unknown,
    apply: (record: CampaignRecord, identity: Identity) => void,
  ): Promise<CampaignRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(transaction, identity, operation, requestKey, request);
      if (previous) return previous;
      const record = await loadCampaign(transaction, identity, id);
      if (record.revision !== expectedRevision) conflict();
      apply(record, identity);
      record.revision++;
      const parsed = CampaignRecordSchema.parse(record);
      await transaction.unsafe(CampaignSql.update, [
        identity.workspaceId,
        parsed.id,
        parsed.revision,
        parsed.state,
        parsed,
      ]);
      await saveRequest(transaction, identity, operation, requestKey, request, parsed);
      return parsed;
    });
  }
}

function applyReserve(record: CampaignRecord, identity: Identity, amount?: number): void {
  if (record.state !== CampaignState.active)
    throw new CatalogError(ErrorCode.conflict, CampaignMessages.notActive);
  if (amount === undefined || record.reservations.length >= CampaignLimits.reservations) conflict();
  if (record.budgetSpent + record.budgetReserved + amount > record.budgetLimit)
    throw new CatalogError(ErrorCode.conflict, CampaignMessages.budgetExceeded);
  record.budgetReserved += amount;
  record.reservations.push({
    id: crypto.randomUUID(),
    actorId: identity.identityId,
    amount,
    state: ReservationState.reserved,
    briefRevision: record.briefRevision,
    time: Date.now(),
  });
}

function applyReservationClose(
  record: CampaignRecord,
  reservationId: string | undefined,
  action: string,
): void {
  const entry = record.reservations.find(
    (item) => item.id === reservationId && item.state === ReservationState.reserved,
  );
  if (!entry) conflict();
  record.budgetReserved -= entry.amount;
  if (action === ReservationAction.settle) {
    record.budgetSpent += entry.amount;
    entry.state = ReservationState.settled;
    return;
  }
  entry.state = ReservationState.released;
}

function reconcileReservations(record: CampaignRecord): void {
  for (const entry of record.reservations) {
    if (entry.state !== ReservationState.reserved) continue;
    record.budgetReserved -= entry.amount;
    entry.state = ReservationState.reconciled;
  }
}

function requireOwner(record: CampaignRecord, identity: Identity): void {
  if (record.ownerId !== identity.identityId)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadCampaign(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<CampaignRecord> {
  const record = CampaignRowsSchema.parse(
    await transaction.unsafe(CampaignSql.read, [identity.workspaceId, id, identity.identityId]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, CampaignMessages.missing);
  return record;
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<CampaignRecord | null> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [CampaignLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = CampaignReplayRowsSchema.parse(
    await transaction.unsafe(CampaignSql.replay, [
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
  record: CampaignRecord,
): Promise<void> {
  await transaction.unsafe(CampaignSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    record,
  ]);
}
