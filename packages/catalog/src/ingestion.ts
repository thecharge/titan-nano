import {
  CatalogSql,
  ErrorCode,
  FormalOutcome,
  IngestionLimits,
  IngestionOperations,
  IngestionSql,
  IngestionState,
  Text,
} from "@titan/constants";
import { CatalogMessages, IngestionMessages } from "@titan/messages";
import {
  type Database,
  type Identity,
  IngestionCorroborateSchema,
  IngestionEvaluateSchema,
  IngestionListSchema,
  IngestionPublishSchema,
  IngestionReadSchema,
  type IngestionRecord,
  IngestionRecordSchema,
  IngestionReplayRowsSchema,
  IngestionRetractSchema,
  IngestionRowsSchema,
  IngestionSubmitSchema,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import {
  checkSourceCoverage,
  computeCorroboration,
  evaluateCandidate,
} from "./ingestion-checks.ts";
import { CatalogError, digest } from "./validation.ts";

export class IngestionStore {
  constructor(private readonly database: Database) {}

  async submit(caller: Identity, input: unknown): Promise<IngestionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IngestionSubmitSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        IngestionOperations.submit,
        request.requestKey,
        request,
      );
      if (previous !== null) return IngestionRecordSchema.parse(previous);
      const omittedFacts = checkSourceCoverage(request.claim, request.sources);
      const record = IngestionRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        claim: request.claim,
        extractorVersion: request.extractorVersion,
        policyRevision: request.policyRevision,
        sources: request.sources,
        coveragePassed: omittedFacts.length === 0,
        omittedFacts,
        evaluation: null,
        corroboration: computeCorroboration(request.sources, false),
        state: omittedFacts.length === 0 ? IngestionState.unassessed : IngestionState.quarantined,
      });
      await transaction.unsafe(IngestionSql.create, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record.state,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        IngestionOperations.submit,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async evaluate(caller: Identity, input: unknown): Promise<IngestionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IngestionEvaluateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        IngestionOperations.evaluate,
        request.requestKey,
        request,
      );
      if (previous !== null) return IngestionRecordSchema.parse(previous);
      const current = await loadIngestion(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision) conflict();
      if (!current.coveragePassed)
        throw new CatalogError(ErrorCode.conflict, IngestionMessages.publishBlocked);
      const evaluation = evaluateCandidate(
        current.claim,
        request.formula,
        request.mutants,
        request.expectedBatchSize,
        request.evaluatorBatch,
      );
      const quarantined =
        evaluation.formalOutcome !== FormalOutcome.passed ||
        !evaluation.evaluatorValid ||
        evaluation.survivedCount > 0;
      const updated = IngestionRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        evaluation,
        state: quarantined ? IngestionState.quarantined : IngestionState.unassessed,
      });
      await saveIngestion(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        IngestionOperations.evaluate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async corroborate(caller: Identity, input: unknown): Promise<IngestionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IngestionCorroborateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        IngestionOperations.corroborate,
        request.requestKey,
        request,
      );
      if (previous !== null) return IngestionRecordSchema.parse(previous);
      const current = await loadIngestion(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision) conflict();
      const sources = [...current.sources, ...request.additionalSources];
      if (sources.length > IngestionLimits.sources) conflict();
      const corroboration = computeCorroboration(sources, request.contradictingReview);
      const invalidate =
        current.state === IngestionState.trusted &&
        (request.contradictingReview ||
          corroboration.eligibleGroups < (current.corroboration?.eligibleGroups ?? 0));
      const updated = IngestionRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        sources,
        corroboration,
        state: invalidate ? IngestionState.stale : current.state,
      });
      await saveIngestion(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        IngestionOperations.corroborate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async publish(caller: Identity, input: unknown): Promise<IngestionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IngestionPublishSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        IngestionOperations.publish,
        request.requestKey,
        request,
      );
      if (previous !== null) return IngestionRecordSchema.parse(previous);
      const current = await loadIngestion(transaction, identity, request.id);
      if (
        current.revision !== request.expectedRevision ||
        current.policyRevision !== request.currentPolicyRevision
      )
        conflict();
      const evaluation = current.evaluation;
      const corroboration = current.corroboration;
      const ready =
        current.coveragePassed &&
        evaluation !== null &&
        evaluation.formalOutcome === FormalOutcome.passed &&
        evaluation.evaluatorValid &&
        evaluation.survivedCount === 0 &&
        !evaluation.unassessed &&
        corroboration !== null &&
        !corroboration.hasContradiction &&
        corroboration.eligibleGroups > 0 &&
        current.sources.every((source) => !source.retracted);
      if (!ready) throw new CatalogError(ErrorCode.conflict, IngestionMessages.publishBlocked);
      const updated = IngestionRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: IngestionState.trusted,
      });
      await saveIngestion(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        IngestionOperations.publish,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async retract(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IngestionRetractSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        IngestionOperations.retract,
        request.requestKey,
        request,
      );
      if (previous !== null) return previous;
      const rows = IngestionRowsSchema.parse(
        await transaction.unsafe(IngestionSql.bySource, [identity.workspaceId, request.sourceId]),
      );
      const affectedIds: string[] = [];
      for (const row of rows) {
        const sources = row.record.sources.map((source) =>
          source.id === request.sourceId ? { ...source, retracted: true, eligible: false } : source,
        );
        const updated = IngestionRecordSchema.parse({
          ...row.record,
          revision: row.record.revision + 1,
          sources,
          corroboration: computeCorroboration(
            sources,
            row.record.corroboration?.hasContradiction ?? false,
          ),
          state: IngestionState.stale,
        });
        await saveIngestion(transaction, identity, updated);
        affectedIds.push(updated.id);
      }
      const result = { sourceId: request.sourceId, affectedIds };
      await saveRequest(
        transaction,
        identity,
        IngestionOperations.retract,
        request.requestKey,
        request,
        result,
      );
      return result;
    });
  }

  async read(caller: Identity, input: unknown): Promise<IngestionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IngestionReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadIngestion(transaction, identity, request.id);
    });
  }

  async list(caller: Identity, input: unknown): Promise<IngestionRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = IngestionListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return IngestionRowsSchema.parse(
        await transaction.unsafe(IngestionSql.list, [
          identity.workspaceId,
          request.trustedOnly,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadIngestion(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<IngestionRecord> {
  const record = IngestionRowsSchema.parse(
    await transaction.unsafe(IngestionSql.read, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, IngestionMessages.missing);
  return record;
}

async function saveIngestion(
  transaction: Transaction,
  identity: Identity,
  record: IngestionRecord,
): Promise<void> {
  await transaction.unsafe(IngestionSql.update, [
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
    [IngestionLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = IngestionReplayRowsSchema.parse(
    await transaction.unsafe(IngestionSql.replay, [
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
  await transaction.unsafe(IngestionSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
