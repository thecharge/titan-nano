import {
  AccessRole,
  ArtifactRootSettings,
  ArtifactRootSql,
  ErrorCode,
  KnowledgeScope,
} from "@titan/constants";
import { ArtifactRootMessages, CatalogMessages } from "@titan/messages";
import {
  ArtifactDirectoryIdentitySchema,
  type ArtifactRoot,
  ArtifactRootAllowedRowsSchema,
  type ArtifactRootCandidate,
  ArtifactRootRegisterSchema,
  ArtifactRootRequestRowsSchema,
  ArtifactRootSchema,
  type ArtifactRootVerifier,
  ArtifactStoredRootsSchema,
  type Database,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { queryBeforeDeadline } from "./deadline.ts";
import { CatalogError, digest } from "./validation.ts";

export async function registerArtifactRoot(
  database: Database,
  caller: Identity,
  input: unknown,
  verify: ArtifactRootVerifier,
): Promise<ArtifactRoot> {
  const identity = RequestIdentitySchema.parse(caller);
  const request = ArtifactRootRegisterSchema.parse(input);
  return database.begin(async (transaction) => {
    await requireRootAuthority(transaction, identity, request);
    await queryBeforeDeadline(transaction.unsafe(ArtifactRootSql.lock));
    const replay = ArtifactRootRequestRowsSchema.parse(
      await transaction.unsafe(ArtifactRootSql.previous, [
        identity.workspaceId,
        identity.identityId,
        request.requestKey,
      ]),
    )[0];
    if (replay && replay.digest !== digest(request))
      throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
    const registered = ArtifactStoredRootsSchema.parse(
      await transaction.unsafe(ArtifactRootSql.registered, [ArtifactRootSettings.maximumRoots + 1]),
    ).map((row) => row.record);
    if (
      registered.length > ArtifactRootSettings.maximumRoots ||
      (!replay && registered.length >= ArtifactRootSettings.maximumRoots)
    )
      throw new CatalogError(ErrorCode.conflict, ArtifactRootMessages.capacity);
    const existing = registered.find(
      (root) => root.workspaceId === identity.workspaceId && root.id === replay?.record.id,
    );
    const checked = ArtifactDirectoryIdentitySchema.parse(
      await verify(
        {
          scope: request.scope,
          ownerId: request.ownerId,
          projectId: request.projectId,
          location: request.location,
        },
        registered.filter((root) => root !== existing),
      ),
    );
    if (existing && (existing.device !== checked.device || existing.inode !== checked.inode))
      throw new CatalogError(ErrorCode.conflict, ArtifactRootMessages.changed);
    if (replay) return replay.record;
    const record = ArtifactRootSchema.parse({
      workspaceId: identity.workspaceId,
      id: crypto.randomUUID(),
      scope: request.scope,
      ownerId: request.ownerId,
      projectId: request.projectId,
      active: true,
    });
    await transaction.unsafe(ArtifactRootSql.save, [
      identity.workspaceId,
      record.id,
      record.scope,
      record.scope === KnowledgeScope.user ? record.ownerId : record.projectId,
      record.ownerId,
      record.projectId,
      request.location,
      checked.device,
      checked.inode,
    ]);
    await transaction.unsafe(ArtifactRootSql.remember, [
      identity.workspaceId,
      identity.identityId,
      request.requestKey,
      digest(request),
      record.id,
      record,
    ]);
    return record;
  });
}

async function requireRootAuthority(
  transaction: Transaction,
  identity: Identity,
  candidate: ArtifactRootCandidate,
): Promise<void> {
  if ((await authorize(transaction, identity, false)) !== AccessRole.owner)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  const allowed = ArtifactRootAllowedRowsSchema.parse(
    await transaction.unsafe(ArtifactRootSql.scope, [
      identity.workspaceId,
      candidate.ownerId,
      candidate.projectId,
      identity.identityId,
      candidate.scope,
    ]),
  )[0]?.allowed;
  if (!allowed) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}
