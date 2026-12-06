import {
  CatalogSql,
  DirectiveKind,
  DirectiveState,
  ErrorCode,
  SteeringLimits,
  SteeringOperations,
  SteeringSql,
  Text,
} from "@titan/constants";
import { CatalogMessages, SteeringMessages } from "@titan/messages";
import {
  type Database,
  type Identity,
  RequestIdentitySchema,
  SteeringAckSchema,
  SteeringDirectSchema,
  SteeringInspectSchema,
  SteeringListSchema,
  SteeringOpenSchema,
  type SteeringRecord,
  SteeringRecordSchema,
  SteeringReplayRowsSchema,
  SteeringRowsSchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class SteeringStore {
  constructor(private readonly database: Database) {}

  async open(caller: Identity, input: unknown): Promise<SteeringRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SteeringOpenSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SteeringOperations.open,
        request.requestKey,
        request,
      );
      if (previous) return previous;
      const record = SteeringRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        agreementRevision: 1,
        title: request.title,
        objective: request.objective,
        participants: [...new Set([identity.identityId, ...request.participants])],
        planSteps: request.planSteps,
        activeAttemptRevision: 1,
        approvalsStale: false,
        uncertainEffects: false,
        directives: [],
      });
      await transaction.unsafe(SteeringSql.create, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        SteeringOperations.open,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async direct(caller: Identity, input: unknown): Promise<SteeringRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SteeringDirectSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SteeringOperations.direct,
        request.requestKey,
        request,
      );
      if (previous) return previous;
      const current = await loadSteering(transaction, identity, request.id);
      requireParticipant(current, identity);
      if (
        current.revision !== request.expectedRevision ||
        current.directives.length >= SteeringLimits.directives
      )
        conflict();
      const recalibrating = request.kind === DirectiveKind.recalibrate;
      const nextAgreement = recalibrating
        ? current.agreementRevision + 1
        : current.agreementRevision;
      const uncertain = request.executorDisconnected || request.externalEffectUncertain;
      const updated = SteeringRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        agreementRevision: nextAgreement,
        objective: request.revisedObjective ?? current.objective,
        planSteps: request.nextSteps.length > 0 ? request.nextSteps : current.planSteps,
        activeAttemptRevision: current.activeAttemptRevision + 1,
        approvalsStale: recalibrating || current.approvalsStale,
        uncertainEffects: uncertain || current.uncertainEffects,
        directives: [
          ...current.directives,
          {
            id: crypto.randomUUID(),
            kind: request.kind,
            issuerId: identity.identityId,
            agreementRevision: nextAgreement,
            reason: request.reason,
            nextSteps: request.nextSteps,
            state: DirectiveState.requested,
            uncertainEffect: uncertain,
            acknowledgedBy: null,
            appliedAt: null,
            time: Date.now(),
          },
        ],
      });
      await transaction.unsafe(SteeringSql.update, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        SteeringOperations.direct,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async ack(caller: Identity, input: unknown): Promise<SteeringRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SteeringAckSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SteeringOperations.ack,
        request.requestKey,
        request,
      );
      if (previous) return previous;
      const current = await loadSteering(transaction, identity, request.id);
      requireParticipant(current, identity);
      if (
        current.revision !== request.expectedRevision ||
        request.attemptRevision !== current.activeAttemptRevision
      )
        conflict();
      const found = current.directives.find((entry) => entry.id === request.directiveId);
      if (!found || found.state === DirectiveState.applied) conflict();
      const nextState = request.apply ? DirectiveState.applied : DirectiveState.acknowledged;
      const directives = current.directives.map((entry) =>
        entry.id === request.directiveId
          ? {
              ...entry,
              state: nextState,
              acknowledgedBy: identity.identityId,
              appliedAt: request.apply ? Date.now() : null,
            }
          : entry,
      );
      const updated = SteeringRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        directives,
      });
      await transaction.unsafe(SteeringSql.update, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        SteeringOperations.ack,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async inspect(caller: Identity, input: unknown): Promise<SteeringRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SteeringInspectSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const record = await loadSteering(transaction, identity, request.id);
      requireParticipant(record, identity);
      return record;
    });
  }

  async list(caller: Identity, input: unknown): Promise<SteeringRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SteeringListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return SteeringRowsSchema.parse(
        await transaction.unsafe(SteeringSql.list, [
          identity.workspaceId,
          identity.identityId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }
}

function requireParticipant(record: SteeringRecord, identity: Identity): void {
  if (record.ownerId !== identity.identityId && !record.participants.includes(identity.identityId))
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadSteering(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<SteeringRecord> {
  const record = SteeringRowsSchema.parse(
    await transaction.unsafe(SteeringSql.read, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, SteeringMessages.missing);
  return record;
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<SteeringRecord | null> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [SteeringLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = SteeringReplayRowsSchema.parse(
    await transaction.unsafe(SteeringSql.replay, [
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
  record: SteeringRecord,
): Promise<void> {
  await transaction.unsafe(SteeringSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    record,
  ]);
}
