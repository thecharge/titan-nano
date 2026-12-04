import { AccessRole, CatalogSql, ErrorCode } from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import {
  type CatalogRecord,
  CatalogRowsSchema,
  type Identity,
  MembershipRowsSchema,
  type Transaction,
} from "@titan/types";
import { CatalogError } from "./validation.ts";
export async function authorize(
  transaction: Transaction,
  identity: Identity,
  write: boolean,
): Promise<void> {
  const rows = await transaction.unsafe(CatalogSql.membership, [
    identity.workspaceId,
    identity.identityId,
  ]);
  const member = MembershipRowsSchema.parse(rows)[0];
  if (member === undefined || (write && member.role === AccessRole.reader)) {
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  }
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
  ]);
  const result = CatalogRowsSchema.parse(rows)[0];
  if (result === undefined) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  return result.record;
}
