import {
  CatalogSql,
  DemandLimits,
  DemandOperations,
  DemandSql,
  DemandState,
  ErrorCode,
  ReleaseStage,
  Text,
} from "@titan/constants";
import { CatalogMessages, DemandMessages } from "@titan/messages";
import {
  type Database,
  DemandCreateSchema,
  DemandDispatchSchema,
  DemandListSchema,
  DemandPacketInputSchema,
  DemandReadSchema,
  type DemandRecord,
  DemandRecordSchema,
  DemandReleaseSchema,
  DemandReplayRowsSchema,
  DemandRowsSchema,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class DemandStore {
  constructor(private readonly database: Database) {}

  async create(caller: Identity, input: unknown): Promise<DemandRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DemandCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        DemandOperations.create,
        request.requestKey,
        request,
      );
      if (previous !== null) return DemandRecordSchema.parse(previous);
      const keys = new Set(request.turns.map((turn) => turn.key));
      if (keys.size !== request.turns.length) conflict();
      for (const turn of request.turns) {
        if (turn.after.some((dep) => !keys.has(dep) || dep === turn.key)) conflict();
      }
      const record = DemandRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        title: request.title,
        goal: request.goal,
        state: DemandState.agreed,
        budgetLimit: request.budgetLimit,
        budgetSpent: 0,
        participants: [...new Set([identity.identityId, ...request.participants])],
        turns: request.turns.map((turn) => ({ ...turn, dispatched: false, completed: false })),
        packet: null,
      });
      await transaction.unsafe(DemandSql.create, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record.state,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        DemandOperations.create,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async dispatch(caller: Identity, input: unknown): Promise<DemandRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DemandDispatchSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        DemandOperations.dispatch,
        request.requestKey,
        request,
      );
      if (previous !== null) return DemandRecordSchema.parse(previous);
      const current = await loadDemand(transaction, identity, request.id);
      requireParticipant(current, identity);
      if (current.revision !== request.expectedRevision) conflict();
      const target = current.turns.find((turn) => turn.key === request.turnKey);
      if (!target) throw new CatalogError(ErrorCode.conflict, DemandMessages.unplannedTurn);
      const completedKeys = new Set(
        current.turns.filter((turn) => turn.completed).map((turn) => turn.key),
      );
      if (target.after.some((dep) => !completedKeys.has(dep)))
        throw new CatalogError(ErrorCode.conflict, DemandMessages.unplannedTurn);
      const addedCost = target.dispatched ? 0 : target.budgetCost;
      if (current.budgetSpent + addedCost > current.budgetLimit) conflict();
      const turns = current.turns.map((turn) =>
        turn.key === request.turnKey
          ? { ...turn, dispatched: true, completed: request.markComplete || turn.completed }
          : turn,
      );
      const updated = DemandRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: DemandState.active,
        budgetSpent: current.budgetSpent + addedCost,
        turns,
      });
      await saveDemand(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        DemandOperations.dispatch,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async packet(caller: Identity, input: unknown): Promise<DemandRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DemandPacketInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        DemandOperations.packet,
        request.requestKey,
        request,
      );
      if (previous !== null) return DemandRecordSchema.parse(previous);
      const current = await loadDemand(transaction, identity, request.id);
      requireParticipant(current, identity);
      if (current.revision !== request.expectedRevision) conflict();
      const requiredGates = new Set(current.turns.flatMap((turn) => turn.evidenceGates));
      const passedSet = new Set(request.passedChecks);
      const allCompleted = current.turns.every((turn) => turn.completed);
      const allGatesPassed = [...requiredGates].every((gate) => passedSet.has(gate));
      const independentChallenge = request.challengerActorId !== request.builderActorId;
      if (
        !allCompleted ||
        !allGatesPassed ||
        !independentChallenge ||
        request.evidenceLinks.length === 0
      )
        throw new CatalogError(ErrorCode.conflict, DemandMessages.incompletePacket);
      const updated = DemandRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: DemandState.accepted,
        packet: {
          candidateDigest: request.candidateDigest,
          passedChecks: request.passedChecks,
          challengerActorId: request.challengerActorId,
          builderActorId: request.builderActorId,
          evidenceLinks: request.evidenceLinks,
          acceptanceStage: ReleaseStage.approved,
          publicationStage: ReleaseStage.pending,
          deployedStage: ReleaseStage.pending,
        },
      });
      await saveDemand(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        DemandOperations.packet,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async release(caller: Identity, input: unknown): Promise<DemandRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DemandReleaseSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        DemandOperations.release,
        request.requestKey,
        request,
      );
      if (previous !== null) return DemandRecordSchema.parse(previous);
      const current = await loadDemand(transaction, identity, request.id);
      if (current.ownerId !== identity.identityId || !request.releaseAuthorityGranted)
        throw new CatalogError(ErrorCode.denied, DemandMessages.releaseDenied);
      if (current.revision !== request.expectedRevision || !current.packet) conflict();
      if (request.stage !== ReleaseStage.deployed && request.stage !== ReleaseStage.verified)
        conflict();
      const verified = request.stage === ReleaseStage.verified;
      const packet = verified
        ? {
            ...current.packet,
            publicationStage: ReleaseStage.deployed,
            deployedStage: ReleaseStage.verified,
          }
        : { ...current.packet, publicationStage: ReleaseStage.deployed };
      const state = verified ? DemandState.verified : DemandState.published;
      const updated = DemandRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state,
        packet,
      });
      await saveDemand(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        DemandOperations.release,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async read(caller: Identity, input: unknown): Promise<DemandRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DemandReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const record = await loadDemand(transaction, identity, request.id);
      requireParticipant(record, identity);
      return record;
    });
  }

  async list(caller: Identity, input: unknown): Promise<DemandRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DemandListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return DemandRowsSchema.parse(
        await transaction.unsafe(DemandSql.list, [
          identity.workspaceId,
          identity.identityId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }
}

function requireParticipant(record: DemandRecord, identity: Identity): void {
  if (record.ownerId !== identity.identityId && !record.participants.includes(identity.identityId))
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadDemand(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<DemandRecord> {
  const record = DemandRowsSchema.parse(
    await transaction.unsafe(DemandSql.read, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, DemandMessages.missing);
  return record;
}

async function saveDemand(
  transaction: Transaction,
  identity: Identity,
  record: DemandRecord,
): Promise<void> {
  await transaction.unsafe(DemandSql.update, [
    identity.workspaceId,
    record.id,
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
    [DemandLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = DemandReplayRowsSchema.parse(
    await transaction.unsafe(DemandSql.replay, [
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
  await transaction.unsafe(DemandSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
