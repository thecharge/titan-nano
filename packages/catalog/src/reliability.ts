import {
  CatalogSql,
  CauseStopReason,
  DeadLetterState,
  ErrorCode,
  MergePlanStatus,
  ReliabilityLimits,
  ReliabilityOperations,
  ReliabilitySql,
  Text,
} from "@titan/constants";
import { CatalogMessages, ReliabilityMessages } from "@titan/messages";
import {
  type CauseChainRecord,
  CauseChainRecordSchema,
  CauseChainRowsSchema,
  type CauseCheckInput,
  CauseCheckInputSchema,
  type CauseCheckResult,
  CauseCheckResultSchema,
  type Database,
  type DeadLetterJobRecord,
  DeadLetterJobRecordSchema,
  DeadLetterListSchema,
  DeadLetterRecordSchema,
  DeadLetterReplaySchema,
  DeadLetterRowsSchema,
  type Identity,
  MergePlanCreateSchema,
  type MergePlanRecord,
  MergePlanRecordSchema,
  MergePlanRowsSchema,
  MergePlanTransitionSchema,
  ReliabilityReplayRowsSchema,
  RequestIdentitySchema,
  type ScopedContentRecord,
  ScopedContentRecordSchema,
  ScopedContentRegisterSchema,
  ScopedContentRowsSchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class ReliabilityStore {
  constructor(private readonly database: Database) {}

  async registerContent(caller: Identity, input: unknown): Promise<ScopedContentRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ScopedContentRegisterSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ReliabilityOperations.registerContent,
        request.requestKey,
        request,
      );
      if (previous !== null) return ScopedContentRecordSchema.parse(previous);
      const existing = ScopedContentRowsSchema.parse(
        await transaction.unsafe(ReliabilitySql.scopedRead, [
          identity.workspaceId,
          request.scopeKey,
          request.contentDigest,
        ]),
      )[0]?.record;
      const result = existing
        ? ScopedContentRecordSchema.parse({ ...existing, deduplicated: true })
        : ScopedContentRecordSchema.parse({
            workspaceId: identity.workspaceId,
            scopeKey: request.scopeKey,
            contentDigest: request.contentDigest,
            itemId: crypto.randomUUID(),
            title: request.title,
            deduplicated: false,
          });
      if (!existing) {
        await transaction.unsafe(ReliabilitySql.scopedInsert, [
          identity.workspaceId,
          result.scopeKey,
          result.contentDigest,
          result.itemId,
          result,
        ]);
      }
      await saveRequest(
        transaction,
        identity,
        ReliabilityOperations.registerContent,
        request.requestKey,
        request,
        result,
      );
      return result;
    });
  }

  async mergePlan(caller: Identity, input: unknown): Promise<MergePlanRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = MergePlanCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ReliabilityOperations.mergePlan,
        request.requestKey,
        request,
      );
      if (previous !== null) return MergePlanRecordSchema.parse(previous);
      if (request.sourceItemId === request.targetItemId)
        throw new CatalogError(ErrorCode.conflict, ReliabilityMessages.sameItem);
      const plan = MergePlanRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        scopeKey: request.scopeKey,
        sourceItemId: request.sourceItemId,
        targetItemId: request.targetItemId,
        retainedLinks: [...new Set(request.retainedLinks)],
        rationale: request.rationale,
        status: MergePlanStatus.planned,
        undoSnapshot: request.undoSnapshot,
      });
      await transaction.unsafe(ReliabilitySql.mergeCreate, [
        identity.workspaceId,
        plan.id,
        plan.status,
        plan,
      ]);
      await saveRequest(
        transaction,
        identity,
        ReliabilityOperations.mergePlan,
        request.requestKey,
        request,
        plan,
      );
      return plan;
    });
  }

  async mergeApply(caller: Identity, input: unknown): Promise<MergePlanRecord> {
    return this.transitionMerge(
      caller,
      input,
      ReliabilityOperations.mergeApply,
      MergePlanStatus.planned,
      MergePlanStatus.applied,
    );
  }

  async mergeUndo(caller: Identity, input: unknown): Promise<MergePlanRecord> {
    return this.transitionMerge(
      caller,
      input,
      ReliabilityOperations.mergeUndo,
      MergePlanStatus.applied,
      MergePlanStatus.undone,
    );
  }

  private async transitionMerge(
    caller: Identity,
    input: unknown,
    operation: string,
    expectedStatus: string,
    nextStatus: string,
  ): Promise<MergePlanRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = MergePlanTransitionSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(transaction, identity, operation, request.requestKey, request);
      if (previous !== null) return MergePlanRecordSchema.parse(previous);
      const plan = await loadMergePlan(transaction, identity, request.planId);
      if (plan.revision !== request.expectedRevision || plan.status !== expectedStatus) conflict();
      const updated = MergePlanRecordSchema.parse({
        ...plan,
        revision: plan.revision + 1,
        status: nextStatus,
      });
      await transaction.unsafe(ReliabilitySql.mergeUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.status,
        updated,
      ]);
      await saveRequest(transaction, identity, operation, request.requestKey, request, updated);
      return updated;
    });
  }

  async jobRecord(caller: Identity, input: unknown): Promise<DeadLetterJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DeadLetterRecordSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ReliabilityOperations.jobRecord,
        request.requestKey,
        request,
      );
      if (previous !== null) return DeadLetterJobRecordSchema.parse(previous);
      const existing =
        request.jobId !== null ? await maybeLoadJob(transaction, identity, request.jobId) : null;
      const attempts = (existing?.attempts ?? 0) + 1;
      const maxAttempts = existing?.maxAttempts ?? request.maxAttempts;
      const state = attempts >= maxAttempts ? DeadLetterState.deadLetter : DeadLetterState.retrying;
      const record = DeadLetterJobRecordSchema.parse({
        id: existing?.id ?? request.jobId ?? crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: (existing?.revision ?? 0) + 1,
        effectKey: existing?.effectKey ?? request.effectKey,
        title: existing?.title ?? request.title,
        requiredGrants: existing?.requiredGrants ?? [...new Set(request.requiredGrants)],
        maxAttempts,
        attempts,
        state,
        lastError: request.errorMessage,
        history: [...(existing?.history ?? []), request.errorMessage].slice(-64),
      });
      await saveDeadLetterJob(transaction, identity, record);
      await saveRequest(
        transaction,
        identity,
        ReliabilityOperations.jobRecord,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async jobReplay(caller: Identity, input: unknown): Promise<DeadLetterJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DeadLetterReplaySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ReliabilityOperations.jobReplay,
        request.requestKey,
        request,
      );
      if (previous !== null) return DeadLetterJobRecordSchema.parse(previous);
      const job = await loadJob(transaction, identity, request.jobId);
      if (job.revision !== request.expectedRevision) conflict();
      const grantsOk = job.requiredGrants.every((grant) => request.callerGrants.includes(grant));
      if (!grantsOk) throw new CatalogError(ErrorCode.denied, ReliabilityMessages.grantsRequired);
      const nextState = request.succeed ? DeadLetterState.succeeded : DeadLetterState.replayed;
      const updated = DeadLetterJobRecordSchema.parse({
        ...job,
        revision: job.revision + 1,
        attempts: job.attempts + 1,
        state: nextState,
        lastError: request.succeed ? null : job.lastError,
        history: [...job.history, nextState].slice(-64),
      });
      await saveDeadLetterJob(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        ReliabilityOperations.jobReplay,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async jobsList(caller: Identity, input: unknown): Promise<readonly DeadLetterJobRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DeadLetterListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return DeadLetterRowsSchema.parse(
        await transaction.unsafe(ReliabilitySql.jobList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
    });
  }

  async causeCheck(caller: Identity, input: unknown): Promise<CauseCheckResult> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CauseCheckInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ReliabilityOperations.causeCheck,
        request.requestKey,
        request,
      );
      if (previous !== null) return CauseCheckResultSchema.parse(previous);
      const existing = CauseChainRowsSchema.parse(
        await transaction.unsafe(ReliabilitySql.chainRead, [identity.workspaceId, request.chainId]),
      )[0]?.record;
      const now = request.nowMs ?? Date.now();
      const chain: CauseChainRecord = existing ?? {
        chainId: request.chainId,
        workspaceId: identity.workspaceId,
        nodes: [],
        domains: [],
        startedAtMs: now,
        steps: 0,
      };
      const nodeKey = `${request.serverId}${Text.colon}${request.targetKey}`;
      const result = evaluateCauseStep(chain, nodeKey, request, now);
      if (!request.emulate && result.admitted) {
        const updated = CauseChainRecordSchema.parse({
          ...chain,
          nodes: [...chain.nodes, nodeKey],
          domains: [...chain.domains, request.domain],
          steps: result.steps,
        });
        await transaction.unsafe(ReliabilitySql.chainUpsert, [
          identity.workspaceId,
          updated.chainId,
          updated,
        ]);
      }
      await saveRequest(
        transaction,
        identity,
        ReliabilityOperations.causeCheck,
        request.requestKey,
        request,
        result,
      );
      return result;
    });
  }
}

function evaluateCauseStep(
  chain: CauseChainRecord,
  nodeKey: string,
  request: CauseCheckInput,
  now: number,
): CauseCheckResult {
  const repeats = chain.nodes.filter((entry) => entry === nodeKey).length + 1;
  const depth = chain.nodes.length + 1;
  const steps = chain.steps + 1;
  const elapsed = now - chain.startedAtMs;
  const reason = selectCauseStopReason(repeats, depth, steps, elapsed, request);
  return CauseCheckResultSchema.parse({
    chainId: chain.chainId,
    admitted: reason === CauseStopReason.admitted,
    reason,
    depth,
    steps,
    repeats,
    emulated: request.emulate,
  });
}

function selectCauseStopReason(
  repeats: number,
  depth: number,
  steps: number,
  elapsed: number,
  limits: CauseCheckInput,
): string {
  if (repeats > limits.maxRepeats) return CauseStopReason.repeatExceeded;
  if (repeats > 1) return CauseStopReason.loopDetected;
  if (depth > limits.maxDepth) return CauseStopReason.depthExceeded;
  if (steps > limits.maxSteps) return CauseStopReason.stepsExceeded;
  if (elapsed > limits.maxElapsedMs) return CauseStopReason.timeExceeded;
  return CauseStopReason.admitted;
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadMergePlan(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<MergePlanRecord> {
  const record = MergePlanRowsSchema.parse(
    await transaction.unsafe(ReliabilitySql.mergeRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, ReliabilityMessages.missing);
  return record;
}

async function maybeLoadJob(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<DeadLetterJobRecord | null> {
  return (
    DeadLetterRowsSchema.parse(
      await transaction.unsafe(ReliabilitySql.jobRead, [identity.workspaceId, id]),
    )[0]?.record ?? null
  );
}

async function loadJob(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<DeadLetterJobRecord> {
  const record = await maybeLoadJob(transaction, identity, id);
  if (!record) throw new CatalogError(ErrorCode.missing, ReliabilityMessages.missing);
  return record;
}

async function saveDeadLetterJob(
  transaction: Transaction,
  identity: Identity,
  record: DeadLetterJobRecord,
): Promise<void> {
  await transaction.unsafe(ReliabilitySql.jobUpsert, [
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
    [ReliabilityLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = ReliabilityReplayRowsSchema.parse(
    await transaction.unsafe(ReliabilitySql.replay, [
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
  await transaction.unsafe(ReliabilitySql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
