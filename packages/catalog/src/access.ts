import {
  AccessRole,
  AuthMode,
  AuthSql,
  CatalogSql,
  ErrorCode,
  ProjectSettings,
} from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import {
  type CatalogRecord,
  CatalogRowsSchema,
  type Database,
  type Identity,
  MembershipRowsSchema,
  type Transaction,
} from "@titan/types";
import { queryBeforeDeadline } from "./deadline.ts";
import { CatalogError } from "./validation.ts";

export async function currentMember(database: Database | Transaction, identity: Identity) {
  const access = identity.requestAccess;
  const account = access?.mode === AuthMode.jwt ? access : null;
  const rows = await queryBeforeDeadline(
    database.unsafe(AuthSql.member, [
      identity.workspaceId,
      identity.identityId,
      access?.revision ?? null,
      access?.mode ?? null,
      account?.issuer ?? null,
      account?.subject ?? null,
      account?.expiresAt ?? null,
    ]),
  );
  const member = MembershipRowsSchema.parse(rows)[0];
  if (!member) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  return member.role;
}
export async function authorize(transaction: Transaction, identity: Identity, write: boolean) {
  await queryBeforeDeadline(transaction.unsafe(AuthSql.readLock, [identity.workspaceId]));
  const role = await currentMember(transaction, identity);
  if (write && role === AccessRole.reader) {
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  }
  return role;
}

export async function read(
  transaction: Transaction,
  identity: Identity,
  id: string,
  revision: number | null,
): Promise<CatalogRecord> {
  const rows = await transaction.unsafe(CatalogSql.read, [
    identity.workspaceId,
    id,
    revision,
    identity.identityId,
    identity.contextId ?? ProjectSettings.defaultContext,
  ]);
  const result = CatalogRowsSchema.parse(rows)[0];
  if (result === undefined) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  return result.record;
}
