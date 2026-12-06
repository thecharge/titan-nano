import {
  AccessRole,
  CatalogSql,
  ErrorCode,
  FeedStatus,
  ServerRelease,
  Text,
  UpgradeLimits,
  UpgradeOperations,
  UpgradePhase,
  UpgradeSql,
} from "@titan/constants";
import { CatalogMessages, UpgradeMessages } from "@titan/messages";
import {
  type Database,
  type Identity,
  type ReleaseCandidate,
  RequestIdentitySchema,
  type Transaction,
  UpgradeCheckSchema,
  UpgradePolicySchema,
  UpgradeReadSchema,
  UpgradeReplayRowsSchema,
  UpgradeRowsSchema,
  UpgradeRunSchema,
  type UpgradeStateRecord,
  UpgradeStateRecordSchema,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class UpgradeStore {
  constructor(private readonly database: Database) {}

  async check(caller: Identity, input: unknown): Promise<UpgradeStateRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = UpgradeCheckSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await requireOwner(transaction, identity);
      const previous = await replay(
        transaction,
        identity,
        UpgradeOperations.check,
        request.requestKey,
        request,
      );
      if (previous !== null) return UpgradeStateRecordSchema.parse(previous);
      const current = await loadState(transaction, identity);
      if (!request.feedReachable) {
        const failed = UpgradeStateRecordSchema.parse({
          ...current,
          revision: current.revision + 1,
          feedStatus: FeedStatus.failed,
        });
        await saveState(transaction, identity, failed);
        await saveRequest(
          transaction,
          identity,
          UpgradeOperations.check,
          request.requestKey,
          request,
          failed,
        );
        return failed;
      }
      if (request.candidate !== null) verifyCandidate(request.candidate, request.expectedDigest);
      const updated = UpgradeStateRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        feedStatus: FeedStatus.fresh,
        available: request.candidate,
      });
      await saveState(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        UpgradeOperations.check,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async setPolicy(caller: Identity, input: unknown): Promise<UpgradeStateRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = UpgradePolicySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await requireOwner(transaction, identity);
      const previous = await replay(
        transaction,
        identity,
        UpgradeOperations.policy,
        request.requestKey,
        request,
      );
      if (previous !== null) return UpgradeStateRecordSchema.parse(previous);
      const current = await loadState(transaction, identity);
      if (current.revision !== request.expectedRevision) conflict();
      const updated = UpgradeStateRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        autoUpgrade: request.autoUpgrade,
      });
      await saveState(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        UpgradeOperations.policy,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async run(caller: Identity, input: unknown): Promise<UpgradeStateRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = UpgradeRunSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await requireOwner(transaction, identity);
      const previous = await replay(
        transaction,
        identity,
        UpgradeOperations.run,
        request.requestKey,
        request,
      );
      if (previous !== null) return UpgradeStateRecordSchema.parse(previous);
      const current = await loadState(transaction, identity);
      if (
        current.revision !== request.expectedRevision ||
        current.journal.length >= UpgradeLimits.maxJournal
      )
        conflict();
      checkRunGuards(current, request);
      const version = current.available?.version ?? current.currentVersion;
      const backupTaken = current.backupTaken || request.nextPhase === UpgradePhase.backedUp;
      const nextCurrentVersion =
        request.nextPhase === UpgradePhase.verified ? version : current.currentVersion;
      const updated = UpgradeStateRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        currentVersion: nextCurrentVersion,
        activePhase: request.nextPhase,
        backupTaken,
        journal: [
          ...current.journal,
          {
            id: crypto.randomUUID(),
            version,
            phase: request.nextPhase,
            actorId: identity.identityId,
            reason: request.reason,
            time: Date.now(),
          },
        ],
      });
      await saveState(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        UpgradeOperations.run,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async read(caller: Identity, input: unknown): Promise<UpgradeStateRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    UpgradeReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadState(transaction, identity);
    });
  }
}

function verifyCandidate(candidate: ReleaseCandidate, expectedDigest: string | null): void {
  const ok =
    candidate.signatureValid &&
    UpgradeLimits.supportedArch.includes(candidate.architecture) &&
    candidate.minSchemaVersion <= UpgradeLimits.currentSchemaVersion &&
    (expectedDigest === null || candidate.digest === expectedDigest);
  if (!ok) throw new CatalogError(ErrorCode.conflict, UpgradeMessages.tampered);
}

function checkRunGuards(
  current: UpgradeStateRecord,
  request: ReturnType<typeof UpgradeRunSchema.parse>,
): void {
  if (request.requestsHostDockerSocket || request.arbitraryCommand !== null)
    throw new CatalogError(ErrorCode.denied, UpgradeMessages.unsafeUpgradeAction);
  if (request.triggeredByAutomation && !current.autoUpgrade)
    throw new CatalogError(ErrorCode.conflict, UpgradeMessages.automationDisabled);
  if (
    (request.nextPhase === UpgradePhase.migrated || request.nextPhase === UpgradePhase.verified) &&
    !current.backupTaken
  )
    throw new CatalogError(ErrorCode.conflict, UpgradeMessages.backupRequired);
}

async function requireOwner(transaction: Transaction, identity: Identity): Promise<void> {
  if ((await authorize(transaction, identity, true)) !== AccessRole.owner)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadState(
  transaction: Transaction,
  identity: Identity,
): Promise<UpgradeStateRecord> {
  const existing = UpgradeRowsSchema.parse(
    await transaction.unsafe(UpgradeSql.read, [identity.workspaceId]),
  )[0]?.record;
  if (existing) return existing;
  return UpgradeStateRecordSchema.parse({
    workspaceId: identity.workspaceId,
    revision: 1,
    currentVersion: ServerRelease.version,
    autoUpgrade: false,
    feedStatus: FeedStatus.stale,
    available: null,
    activePhase: UpgradePhase.idle,
    backupTaken: false,
    journal: [],
  });
}

async function saveState(
  transaction: Transaction,
  identity: Identity,
  record: UpgradeStateRecord,
): Promise<void> {
  await transaction.unsafe(UpgradeSql.upsert, [identity.workspaceId, record.revision, record]);
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<unknown> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [UpgradeLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = UpgradeReplayRowsSchema.parse(
    await transaction.unsafe(UpgradeSql.replay, [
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
  await transaction.unsafe(UpgradeSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
