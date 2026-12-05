import { AccessRole, AuthMode, AuthSql, CatalogSql, ErrorCode, PeopleSql } from "@titan/constants";
import { AuthMessages, CatalogMessages } from "@titan/messages";
import {
  AccessBootstrapRowsSchema,
  AccessReplayRowsSchema,
  AccessRowsSchema,
  AccessSavedChangeSchema,
  type AccessState,
  AccessUpdateSchema,
  type Database,
  type Identity,
  IdentitySchema,
  MembershipRowsSchema,
  PersonIdsSchema,
  RequestIdentitySchema,
  SettingsHistoryInputSchema,
  type Transaction,
  VerifiedSubjectSchema,
} from "@titan/types";
import { authorize } from "./access.ts";
import { queryBeforeDeadline } from "./deadline.ts";
import { CatalogError, digest } from "./validation.ts";

export class AccessStore {
  constructor(private readonly database: Database) {}

  async effective(workspaceId: string): Promise<AccessState> {
    const workspace = IdentitySchema.shape.workspaceId.parse(workspaceId);
    return parsedAccess(
      await queryBeforeDeadline(this.database.unsafe(AuthSql.latest, [workspace])),
    );
  }

  async read(caller: Identity): Promise<AccessState> {
    const identity = RequestIdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      return currentAccess(transaction, identity.workspaceId);
    });
  }

  async history(caller: Identity, input: unknown): Promise<AccessState[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SettingsHistoryInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      return AccessRowsSchema.parse(
        await transaction.unsafe(AuthSql.history, [
          identity.workspaceId,
          request.before,
          request.limit,
        ]),
      );
    });
  }

  async update(caller: Identity, input: unknown, checkedProof?: unknown): Promise<AccessState> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AccessUpdateSchema.parse(input);
    const saved = AccessSavedChangeSchema.parse({
      expectedRevision: request.expectedRevision,
      requestKey: request.requestKey,
      policy: request.policy,
    });
    return this.database.begin(async (transaction) => {
      await queryBeforeDeadline(transaction.unsafe(PeopleSql.lock, [identity.workspaceId]));
      await owner(transaction, identity);
      const replay = AccessReplayRowsSchema.parse(
        await transaction.unsafe(AuthSql.replay, [
          identity.workspaceId,
          identity.identityId,
          request.requestKey,
        ]),
      )[0];
      if (replay) {
        if (replay.digest !== digest(saved))
          throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
        return {
          revision: replay.revision,
          policy: replay.policy,
          ownerSubject: replay.ownerSubject,
        };
      }
      const current = await currentAccess(transaction, identity.workspaceId);
      if (current.revision !== request.expectedRevision)
        throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
      const ownerSubject =
        request.policy.mode === AuthMode.jwt
          ? await checkOwnerProof(
              transaction,
              identity.workspaceId,
              request.policy.issuer,
              checkedProof,
            )
          : null;
      await transaction.unsafe(AuthSql.save, [
        identity.workspaceId,
        current.revision + 1,
        identity.identityId,
        request.requestKey,
        digest(saved),
        request.policy,
        ownerSubject,
      ]);
      await keepReachableOwner(transaction, identity.workspaceId);
      return { revision: current.revision + 1, policy: request.policy, ownerSubject };
    });
  }
}

async function currentAccess(transaction: Transaction, workspaceId: string): Promise<AccessState> {
  return parsedAccess(await transaction.unsafe(AuthSql.latest, [workspaceId]));
}

function parsedAccess(rows: unknown): AccessState {
  return (
    AccessRowsSchema.parse(rows)[0] ?? {
      revision: 0,
      policy: { mode: AuthMode.local },
      ownerSubject: null,
    }
  );
}

export async function initializeAccess(
  transaction: Transaction,
  identity: Identity,
): Promise<void> {
  const saved = AccessBootstrapRowsSchema.parse(
    await transaction.unsafe(AuthSql.bootstrapRead, [identity.workspaceId]),
  )[0];
  if (saved && saved.identityId !== identity.identityId)
    throw new CatalogError(ErrorCode.denied, AuthMessages.bootstrap);
  if ((await currentAccess(transaction, identity.workspaceId)).policy.mode === AuthMode.local)
    await owner(transaction, identity);
  if (!saved)
    await transaction.unsafe(AuthSql.bootstrap, [identity.workspaceId, identity.identityId]);
}

export async function keepReachableOwner(
  transaction: Transaction,
  workspaceId: string,
): Promise<void> {
  const state = await currentAccess(transaction, workspaceId);
  const policy = state.policy;
  if (policy.mode === AuthMode.jwt) {
    const reachable = await transaction.unsafe(AuthSql.reachable, [
      workspaceId,
      policy.issuer,
      state.ownerSubject,
    ]);
    if (!reachable.length) throw new CatalogError(ErrorCode.conflict, AuthMessages.ownerRequired);
    return;
  }
  const bootstrap = AccessBootstrapRowsSchema.parse(
    await transaction.unsafe(AuthSql.bootstrapRead, [workspaceId]),
  )[0];
  if (!bootstrap) {
    const owners = await transaction.unsafe(AuthSql.anyOwner, [workspaceId]);
    if (!owners.length) throw new CatalogError(ErrorCode.conflict, AuthMessages.ownerRequired);
    return;
  }
  const rows = MembershipRowsSchema.parse(
    await transaction.unsafe(CatalogSql.membership, [workspaceId, bootstrap.identityId]),
  );
  if (rows[0]?.role !== AccessRole.owner)
    throw new CatalogError(ErrorCode.conflict, AuthMessages.ownerRequired);
}

async function checkOwnerProof(
  transaction: Transaction,
  workspaceId: string,
  issuer: string,
  input: unknown,
): Promise<string> {
  const proof = VerifiedSubjectSchema.safeParse(input);
  if (!proof.success || proof.data.issuer !== issuer || proof.data.expiresAt <= Date.now())
    throw new CatalogError(ErrorCode.denied, AuthMessages.proofRequired);
  const owners = PersonIdsSchema.parse(
    await transaction.unsafe(AuthSql.ownerBinding, [
      workspaceId,
      proof.data.issuer,
      proof.data.subject,
    ]),
  );
  if (!owners.length) throw new CatalogError(ErrorCode.denied, AuthMessages.proofRequired);
  return proof.data.subject;
}

async function owner(transaction: Transaction, identity: Identity): Promise<void> {
  if ((await authorize(transaction, identity, false)) !== AccessRole.owner)
    throw new CatalogError(ErrorCode.denied, AuthMessages.ownerRequired);
}
