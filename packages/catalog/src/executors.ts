import {
  CatalogSql,
  ErrorCode,
  ExecutorJobState,
  ExecutorLimits,
  ExecutorOperations,
  ExecutorSql,
  ExecutorStatus,
  Text,
} from "@titan/constants";
import { CatalogMessages, ExecutorMessages } from "@titan/messages";
import {
  type Database,
  ExecutorCheckpointSchema,
  ExecutorClaimSchema,
  ExecutorCompleteSchema,
  ExecutorEnqueueSchema,
  type ExecutorJobRecord,
  ExecutorJobRecordSchema,
  ExecutorJobRowsSchema,
  ExecutorListSchema,
  ExecutorReconcileSchema,
  type ExecutorRecord,
  ExecutorRecordSchema,
  ExecutorRegisterSchema,
  ExecutorReplayRowsSchema,
  ExecutorRowsSchema,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class ExecutorStore {
  constructor(private readonly database: Database) {}

  async register(caller: Identity, input: unknown): Promise<ExecutorRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExecutorRegisterSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExecutorOperations.register,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExecutorRecordSchema.parse(previous);
      const existing =
        request.executorId !== null
          ? await maybeLoadExecutor(transaction, identity, request.executorId)
          : null;
      const record = ExecutorRecordSchema.parse({
        id: existing?.id ?? request.executorId ?? crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: (existing?.revision ?? 0) + 1,
        name: request.name,
        backend: request.backend,
        status: request.status,
        capabilities: [...new Set(request.capabilities)],
        grants: [...new Set(request.grants)],
        lastHeartbeatAt: Date.now(),
      });
      await saveExecutor(transaction, identity, record);
      await saveRequest(
        transaction,
        identity,
        ExecutorOperations.register,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async enqueue(caller: Identity, input: unknown): Promise<ExecutorJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExecutorEnqueueSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExecutorOperations.enqueue,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExecutorJobRecordSchema.parse(previous);
      const job = ExecutorJobRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        title: request.title,
        targetExecutorId: request.targetExecutorId,
        requiredCapabilities: [...new Set(request.requiredCapabilities)],
        requiredGrants: [...new Set(request.requiredGrants)],
        fileClaims: [...new Set(request.fileClaims)],
        dependencyDigest: request.dependencyDigest,
        budgetLimit: request.budgetLimit,
        state: ExecutorJobState.queued,
        claimedByExecutorId: null,
        leaseToken: null,
        leaseExpiresAt: null,
        candidateDigest: null,
        checkpoint: null,
        commandEvidence: [],
        reviewValid: false,
      });
      await transaction.unsafe(ExecutorSql.jobCreate, [
        identity.workspaceId,
        job.id,
        identity.identityId,
        job.state,
        job,
      ]);
      await saveRequest(
        transaction,
        identity,
        ExecutorOperations.enqueue,
        request.requestKey,
        request,
        job,
      );
      return job;
    });
  }

  async claim(caller: Identity, input: unknown): Promise<ExecutorJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExecutorClaimSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExecutorOperations.claim,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExecutorJobRecordSchema.parse(previous);
      const executor = await loadExecutor(transaction, identity, request.executorId);
      const job = await loadJob(transaction, identity, request.jobId);
      if (job.revision !== request.expectedRevision || job.state !== ExecutorJobState.queued)
        conflict();
      checkExecutorEligibility(executor, job);
      const active = ExecutorJobRowsSchema.parse(
        await transaction.unsafe(ExecutorSql.jobActiveClaims, [identity.workspaceId]),
      ).map((row) => row.record);
      checkFileClaimConflict(active, job.fileClaims);
      const now = request.nowMs ?? Date.now();
      const updated = ExecutorJobRecordSchema.parse({
        ...job,
        revision: job.revision + 1,
        state: ExecutorJobState.claimed,
        claimedByExecutorId: executor.id,
        leaseToken: crypto.randomUUID(),
        leaseExpiresAt: now + request.leaseMs,
      });
      await saveJob(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        ExecutorOperations.claim,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async checkpoint(caller: Identity, input: unknown): Promise<ExecutorJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExecutorCheckpointSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExecutorOperations.checkpoint,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExecutorJobRecordSchema.parse(previous);
      const job = await loadJob(transaction, identity, request.jobId);
      const now = request.nowMs ?? Date.now();
      assertActiveLease(job, request.expectedRevision, request.leaseToken, now);
      const updated = ExecutorJobRecordSchema.parse({
        ...job,
        revision: job.revision + 1,
        checkpoint: request.checkpoint,
        leaseExpiresAt: now + request.leaseMs,
      });
      await saveJob(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        ExecutorOperations.checkpoint,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async complete(caller: Identity, input: unknown): Promise<ExecutorJobRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExecutorCompleteSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExecutorOperations.complete,
        request.requestKey,
        request,
      );
      if (previous !== null) return ExecutorJobRecordSchema.parse(previous);
      const job = await loadJob(transaction, identity, request.jobId);
      const now = request.nowMs ?? Date.now();
      assertActiveLease(job, request.expectedRevision, request.leaseToken, now);
      if (request.budgetUsed > job.budgetLimit)
        throw new CatalogError(ErrorCode.conflict, ExecutorMessages.budgetExceeded);
      const dependencyUnchanged = request.currentDependencyDigest === job.dependencyDigest;
      const updated = ExecutorJobRecordSchema.parse({
        ...job,
        revision: job.revision + 1,
        state: dependencyUnchanged ? ExecutorJobState.completed : ExecutorJobState.invalidated,
        candidateDigest: request.candidateDigest,
        commandEvidence: request.commandEvidence,
        reviewValid: dependencyUnchanged,
      });
      await saveJob(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        ExecutorOperations.complete,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async reconcile(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExecutorReconcileSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ExecutorOperations.reconcile,
        request.requestKey,
        request,
      );
      if (previous !== null) return previous;
      const executor = await loadExecutor(transaction, identity, request.executorId);
      const now = request.nowMs ?? Date.now();
      const nextExecutor = ExecutorRecordSchema.parse({
        ...executor,
        revision: executor.revision + 1,
        status: request.markOffline ? ExecutorStatus.offline : ExecutorStatus.online,
        lastHeartbeatAt: now,
      });
      await saveExecutor(transaction, identity, nextExecutor);
      const jobs = ExecutorJobRowsSchema.parse(
        await transaction.unsafe(ExecutorSql.jobByExecutor, [identity.workspaceId]),
      ).map((row) => row.record);
      const outcome = await reconcileJobs(transaction, identity, nextExecutor, jobs, now);
      const result = { executor: nextExecutor, ...outcome };
      await saveRequest(
        transaction,
        identity,
        ExecutorOperations.reconcile,
        request.requestKey,
        request,
        result,
      );
      return result;
    });
  }

  async list(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExecutorListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const executors = ExecutorRowsSchema.parse(
        await transaction.unsafe(ExecutorSql.executorList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
      const jobs = ExecutorJobRowsSchema.parse(
        await transaction.unsafe(ExecutorSql.jobList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
      return { executors, jobs };
    });
  }
}

function checkExecutorEligibility(executor: ExecutorRecord, job: ExecutorJobRecord): void {
  const targetOk = job.targetExecutorId === null || job.targetExecutorId === executor.id;
  const capsOk = job.requiredCapabilities.every((cap) => executor.capabilities.includes(cap));
  const grantsOk = job.requiredGrants.every((grant) => executor.grants.includes(grant));
  if (executor.status !== ExecutorStatus.online || !targetOk || !capsOk || !grantsOk)
    throw new CatalogError(ErrorCode.denied, ExecutorMessages.executorOffline);
}

function checkFileClaimConflict(
  activeJobs: readonly ExecutorJobRecord[],
  requestedClaims: readonly string[],
): void {
  const held = new Set(activeJobs.flatMap((job) => job.fileClaims));
  if (requestedClaims.some((file) => held.has(file)))
    throw new CatalogError(ErrorCode.conflict, ExecutorMessages.fileClaimConflict);
}

function assertActiveLease(
  job: ExecutorJobRecord,
  expectedRevision: number,
  leaseToken: string,
  now: number,
): void {
  if (job.revision !== expectedRevision || job.state !== ExecutorJobState.claimed) conflict();
  if (job.leaseToken !== leaseToken || (job.leaseExpiresAt !== null && now >= job.leaseExpiresAt))
    throw new CatalogError(ErrorCode.conflict, ExecutorMessages.staleLease);
}

async function reconcileClaimedJob(
  transaction: Transaction,
  identity: Identity,
  executor: ExecutorRecord,
  job: ExecutorJobRecord,
  now: number,
  uncertainJobIds: string[],
  requeuedJobIds: string[],
): Promise<void> {
  const expired = job.leaseExpiresAt !== null && now >= job.leaseExpiresAt;
  const nextState =
    executor.status === ExecutorStatus.offline
      ? ExecutorJobState.uncertain
      : expired
        ? ExecutorJobState.queued
        : job.state;
  if (nextState === job.state) return;
  const updated = ExecutorJobRecordSchema.parse({
    ...job,
    revision: job.revision + 1,
    state: nextState,
    claimedByExecutorId: nextState === ExecutorJobState.queued ? null : job.claimedByExecutorId,
    leaseToken: null,
    leaseExpiresAt: null,
  });
  await saveJob(transaction, identity, updated);
  if (nextState === ExecutorJobState.uncertain) uncertainJobIds.push(job.id);
  else requeuedJobIds.push(job.id);
}

async function reconcileJobs(
  transaction: Transaction,
  identity: Identity,
  executor: ExecutorRecord,
  jobs: readonly ExecutorJobRecord[],
  now: number,
) {
  const uncertainJobIds: string[] = [];
  const requeuedJobIds: string[] = [];
  const availableQueuedJobIds: string[] = [];
  for (const job of jobs) {
    if (job.state === ExecutorJobState.claimed && job.claimedByExecutorId === executor.id) {
      await reconcileClaimedJob(
        transaction,
        identity,
        executor,
        job,
        now,
        uncertainJobIds,
        requeuedJobIds,
      );
      continue;
    }
    if (
      executor.status === ExecutorStatus.online &&
      job.state === ExecutorJobState.queued &&
      (job.targetExecutorId === null || job.targetExecutorId === executor.id)
    )
      availableQueuedJobIds.push(job.id);
  }
  return { uncertainJobIds, requeuedJobIds, availableQueuedJobIds };
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function maybeLoadExecutor(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<ExecutorRecord | null> {
  return (
    ExecutorRowsSchema.parse(
      await transaction.unsafe(ExecutorSql.executorRead, [identity.workspaceId, id]),
    )[0]?.record ?? null
  );
}

async function loadExecutor(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<ExecutorRecord> {
  const record = await maybeLoadExecutor(transaction, identity, id);
  if (!record) throw new CatalogError(ErrorCode.missing, ExecutorMessages.missing);
  return record;
}

async function saveExecutor(
  transaction: Transaction,
  identity: Identity,
  record: ExecutorRecord,
): Promise<void> {
  await transaction.unsafe(ExecutorSql.executorUpsert, [
    identity.workspaceId,
    record.id,
    record.ownerId,
    record.revision,
    record.status,
    record,
  ]);
}

async function loadJob(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<ExecutorJobRecord> {
  const record = ExecutorJobRowsSchema.parse(
    await transaction.unsafe(ExecutorSql.jobRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, ExecutorMessages.missing);
  return record;
}

async function saveJob(
  transaction: Transaction,
  identity: Identity,
  record: ExecutorJobRecord,
): Promise<void> {
  await transaction.unsafe(ExecutorSql.jobUpdate, [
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
    [ExecutorLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = ExecutorReplayRowsSchema.parse(
    await transaction.unsafe(ExecutorSql.replay, [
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
  await transaction.unsafe(ExecutorSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
