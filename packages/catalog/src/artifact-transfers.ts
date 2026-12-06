import { createHash } from "node:crypto";
import {
  ArtifactIndexSql,
  ArtifactState,
  ArtifactTransferLimits,
  ArtifactTransferOperations,
  ArtifactTransferSql,
  CatalogSql,
  ErrorCode,
  ProjectSettings,
  Text,
} from "@titan/constants";
import { ArtifactTransferMessages, CatalogMessages } from "@titan/messages";
import {
  type ArtifactBackupEntry,
  type ArtifactByteWriter,
  ArtifactDeleteSchema,
  ArtifactDownloadRangeSchema,
  type ArtifactRangeRead,
  type ArtifactRangeReader,
  type ArtifactRecord,
  ArtifactRecordSchema,
  ArtifactRecoverSchema,
  type ArtifactRecoveryReport,
  ArtifactRecoveryReportSchema,
  ArtifactRowsSchema,
  ArtifactTransferReplayRowsSchema,
  ArtifactUpdateMetadataSchema,
  ArtifactUploadCancelSchema,
  ArtifactUploadCompleteSchema,
  type ArtifactUploadSession,
  ArtifactUploadSessionSchema,
  ArtifactUploadStartSchema,
  type Database,
  type Identity,
  IdRowsSchema,
  PendingUploadRowsSchema,
  RequestIdentitySchema,
  RevisionObjectRowsSchema,
  RootLocationRowsSchema,
  type Transaction,
  UploadRowsSchema,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class ArtifactTransferStore {
  constructor(private readonly database: Database) {}

  async uploadStart(caller: Identity, input: unknown): Promise<ArtifactUploadSession> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ArtifactUploadStartSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ArtifactTransferOperations.uploadStart,
        request.requestKey,
        request,
      );
      if (previous !== null) return ArtifactUploadSessionSchema.parse(previous);
      if (request.expectedBytes > request.quotaBytes)
        throw new CatalogError(ErrorCode.conflict, ArtifactTransferMessages.quotaExceeded);
      const root = RootLocationRowsSchema.parse(
        await transaction.unsafe(ArtifactTransferSql.rootLocation, [
          identity.workspaceId,
          identity.identityId,
          identity.contextId ?? ProjectSettings.defaultContext,
          request.rootId,
        ]),
      )[0];
      if (!root?.active) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
      const uploadId = crypto.randomUUID();
      const artifactId = crypto.randomUUID();
      const objectKey = crypto.randomUUID();
      await transaction.unsafe(ArtifactTransferSql.insertArtifact, [
        identity.workspaceId,
        artifactId,
        root.scope,
        root.scopeId,
        root.ownerId,
        root.projectId,
        request.name,
        request.mediaType,
        request.tags,
        request.metadata,
      ]);
      await transaction.unsafe(ArtifactTransferSql.insertRevision, [
        identity.workspaceId,
        artifactId,
        1,
        root.id,
        root.scope,
        root.scopeId,
        objectKey,
        request.expectedBytes,
        request.expectedChecksum,
        request.mediaType,
      ]);
      await transaction.unsafe(ArtifactTransferSql.insertUpload, [
        identity.workspaceId,
        uploadId,
        artifactId,
        1,
        root.id,
        objectKey,
        identity.identityId,
        request.expectedBytes,
        request.expectedChecksum,
        request.quotaBytes,
      ]);
      const session = ArtifactUploadSessionSchema.parse({
        uploadId,
        artifactId,
        revision: 1,
        rootId: root.id,
        objectKey,
        expectedBytes: request.expectedBytes,
        expectedChecksum: request.expectedChecksum,
        quotaBytes: request.quotaBytes,
        state: ArtifactTransferLimits.uploadPending,
      });
      await saveRequest(
        transaction,
        identity,
        ArtifactTransferOperations.uploadStart,
        request.requestKey,
        request,
        session,
      );
      return session;
    });
  }

  async uploadComplete(
    caller: Identity,
    input: unknown,
    writeBytes: ArtifactByteWriter,
  ): Promise<ArtifactRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ArtifactUploadCompleteSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ArtifactTransferOperations.uploadComplete,
        request.requestKey,
        request,
      );
      if (previous !== null) return ArtifactRecordSchema.parse(previous);
      const upload = UploadRowsSchema.parse(
        await transaction.unsafe(ArtifactTransferSql.readUpload, [
          identity.workspaceId,
          request.uploadId,
        ]),
      )[0];
      if (!upload || upload.ownerId !== identity.identityId)
        throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
      if (upload.state !== ArtifactTransferLimits.uploadPending)
        throw new CatalogError(ErrorCode.conflict, ArtifactTransferMessages.uploadClosed);
      const root = RootLocationRowsSchema.parse(
        await transaction.unsafe(ArtifactTransferSql.rootLocation, [
          identity.workspaceId,
          identity.identityId,
          identity.contextId ?? ProjectSettings.defaultContext,
          upload.rootId,
        ]),
      )[0];
      if (!root) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
      const bytes = Buffer.from(request.dataBase64, ArtifactTransferLimits.base64);
      const actualChecksum = createHash(Text.sha256).update(bytes).digest(Text.hex);
      if (bytes.length > upload.quotaBytes)
        throw new CatalogError(ErrorCode.conflict, ArtifactTransferMessages.quotaExceeded);
      if (bytes.length !== upload.expectedBytes || actualChecksum !== upload.expectedChecksum)
        throw new CatalogError(ErrorCode.conflict, ArtifactTransferMessages.checksumMismatch);
      await writeBytes(root.location, upload.objectKey, bytes);
      await transaction.unsafe(ArtifactTransferSql.markRevision, [
        identity.workspaceId,
        upload.artifactId,
        upload.revision,
        ArtifactState.Ready,
        bytes.length,
        actualChecksum,
      ]);
      await transaction.unsafe(ArtifactTransferSql.markArtifactReady, [
        identity.workspaceId,
        upload.artifactId,
        upload.revision,
      ]);
      await transaction.unsafe(ArtifactTransferSql.completeUpload, [
        identity.workspaceId,
        upload.id,
        ArtifactTransferLimits.uploadCompleted,
      ]);
      const record = await readScopedArtifact(transaction, identity, upload.artifactId);
      await saveRequest(
        transaction,
        identity,
        ArtifactTransferOperations.uploadComplete,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async uploadCancel(caller: Identity, input: unknown): Promise<ArtifactUploadSession> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ArtifactUploadCancelSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ArtifactTransferOperations.uploadCancel,
        request.requestKey,
        request,
      );
      if (previous !== null) return ArtifactUploadSessionSchema.parse(previous);
      const upload = UploadRowsSchema.parse(
        await transaction.unsafe(ArtifactTransferSql.readUpload, [
          identity.workspaceId,
          request.uploadId,
        ]),
      )[0];
      if (!upload || upload.ownerId !== identity.identityId)
        throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
      if (upload.state !== ArtifactTransferLimits.uploadPending)
        throw new CatalogError(ErrorCode.conflict, ArtifactTransferMessages.uploadClosed);
      await transaction.unsafe(ArtifactTransferSql.completeUpload, [
        identity.workspaceId,
        upload.id,
        ArtifactTransferLimits.uploadCancelled,
      ]);
      await transaction.unsafe(ArtifactTransferSql.markRevision, [
        identity.workspaceId,
        upload.artifactId,
        upload.revision,
        ArtifactState.Failed,
        upload.expectedBytes,
        upload.expectedChecksum,
      ]);
      await transaction.unsafe(ArtifactTransferSql.markArtifactState, [
        identity.workspaceId,
        upload.artifactId,
        ArtifactState.Failed,
      ]);
      const session = ArtifactUploadSessionSchema.parse({
        uploadId: upload.id,
        artifactId: upload.artifactId,
        revision: upload.revision,
        rootId: upload.rootId,
        objectKey: upload.objectKey,
        expectedBytes: upload.expectedBytes,
        expectedChecksum: upload.expectedChecksum,
        quotaBytes: upload.quotaBytes,
        state: ArtifactTransferLimits.uploadCancelled,
      });
      await saveRequest(
        transaction,
        identity,
        ArtifactTransferOperations.uploadCancel,
        request.requestKey,
        request,
        session,
      );
      return session;
    });
  }

  async downloadRange(
    caller: Identity,
    input: unknown,
    readRange: ArtifactRangeReader,
  ): Promise<ArtifactRangeRead> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ArtifactDownloadRangeSchema.parse(input);
    const located = await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const row = RevisionObjectRowsSchema.parse(
        await transaction.unsafe(ArtifactTransferSql.readRevisionObject, [
          identity.workspaceId,
          identity.identityId,
          identity.contextId ?? ProjectSettings.defaultContext,
          request.id,
          request.revision,
        ]),
      )[0];
      if (!row) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
      return row;
    });
    return readRange(
      located.location,
      located.objectKey,
      request.start,
      request.end,
      request.ifNoneMatch,
    );
  }

  async updateMetadata(caller: Identity, input: unknown): Promise<ArtifactRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ArtifactUpdateMetadataSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ArtifactTransferOperations.updateMetadata,
        request.requestKey,
        request,
      );
      if (previous !== null) return ArtifactRecordSchema.parse(previous);
      const updated = IdRowsSchema.parse(
        await transaction.unsafe(ArtifactTransferSql.updateMetadata, [
          identity.workspaceId,
          identity.identityId,
          identity.contextId ?? ProjectSettings.defaultContext,
          request.id,
          request.name,
          request.tags,
          request.metadata,
        ]),
      )[0];
      if (!updated) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
      const record = await readScopedArtifact(transaction, identity, request.id);
      await saveRequest(
        transaction,
        identity,
        ArtifactTransferOperations.updateMetadata,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async remove(caller: Identity, input: unknown): Promise<ArtifactRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ArtifactDeleteSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ArtifactTransferOperations.remove,
        request.requestKey,
        request,
      );
      if (previous !== null) return ArtifactRecordSchema.parse(previous);
      const deleted = IdRowsSchema.parse(
        await transaction.unsafe(ArtifactTransferSql.softDelete, [
          identity.workspaceId,
          identity.identityId,
          identity.contextId ?? ProjectSettings.defaultContext,
          request.id,
        ]),
      )[0];
      if (!deleted) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
      const record = await readScopedArtifact(transaction, identity, request.id);
      await saveRequest(
        transaction,
        identity,
        ArtifactTransferOperations.remove,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async recover(
    caller: Identity,
    input: unknown,
    readRange: ArtifactRangeReader,
  ): Promise<ArtifactRecoveryReport> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ArtifactRecoverSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        ArtifactTransferOperations.recover,
        request.requestKey,
        request,
      );
      if (previous !== null) return ArtifactRecoveryReportSchema.parse(previous);
      const failedUploads = await recoverPendingUploads(transaction, identity);
      const cleanedDeletions = await recoverDeletingArtifacts(transaction, identity);
      const missingObjects = await verifyBackupManifest(
        transaction,
        identity,
        request.backupManifest,
        readRange,
      );
      const report = ArtifactRecoveryReportSchema.parse({
        failedUploads,
        cleanedDeletions,
        backupVerified: missingObjects.length === 0,
        missingObjects,
      });
      await saveRequest(
        transaction,
        identity,
        ArtifactTransferOperations.recover,
        request.requestKey,
        request,
        report,
      );
      return report;
    });
  }
}

async function recoverPendingUploads(
  transaction: Transaction,
  identity: Identity,
): Promise<string[]> {
  const pending = PendingUploadRowsSchema.parse(
    await transaction.unsafe(ArtifactTransferSql.pendingUploads, [
      identity.workspaceId,
      identity.identityId,
    ]),
  );
  const failedUploads: string[] = [];
  for (const row of pending) {
    await transaction.unsafe(ArtifactTransferSql.completeUpload, [
      identity.workspaceId,
      row.id,
      ArtifactTransferLimits.uploadFailed,
    ]);
    await transaction.unsafe(ArtifactTransferSql.markArtifactState, [
      identity.workspaceId,
      row.artifactId,
      ArtifactState.Failed,
    ]);
    failedUploads.push(row.id);
  }
  return failedUploads;
}

async function recoverDeletingArtifacts(
  transaction: Transaction,
  identity: Identity,
): Promise<string[]> {
  const deleting = IdRowsSchema.parse(
    await transaction.unsafe(ArtifactTransferSql.deletingArtifacts, [
      identity.workspaceId,
      identity.identityId,
      identity.contextId ?? ProjectSettings.defaultContext,
    ]),
  );
  const cleaned: string[] = [];
  for (const row of deleting) {
    await transaction.unsafe(ArtifactTransferSql.markArtifactState, [
      identity.workspaceId,
      row.id,
      ArtifactState.Deleted,
    ]);
    cleaned.push(row.id);
  }
  return cleaned;
}

async function verifyBackupManifest(
  transaction: Transaction,
  identity: Identity,
  entries: readonly ArtifactBackupEntry[],
  readRange: ArtifactRangeReader,
): Promise<string[]> {
  const missing: string[] = [];
  for (const entry of entries) {
    const ok = await checkBackupEntry(transaction, identity, entry, readRange);
    if (!ok) missing.push(entry.artifactId);
  }
  return missing;
}

async function checkBackupEntry(
  transaction: Transaction,
  identity: Identity,
  entry: ArtifactBackupEntry,
  readRange: ArtifactRangeReader,
): Promise<boolean> {
  const row = RevisionObjectRowsSchema.parse(
    await transaction.unsafe(ArtifactTransferSql.readRevisionObject, [
      identity.workspaceId,
      identity.identityId,
      identity.contextId ?? ProjectSettings.defaultContext,
      entry.artifactId,
      entry.revision,
    ]),
  )[0];
  if (!row || row.checksum !== entry.checksum) return false;
  try {
    const checked = await readRange(row.location, row.objectKey, 0, 0, entry.checksum);
    return checked.checksum === entry.checksum;
  } catch {
    return false;
  }
}

async function readScopedArtifact(
  transaction: Transaction,
  identity: Identity,
  artifactId: string,
): Promise<ArtifactRecord> {
  const record = ArtifactRowsSchema.parse(
    await transaction.unsafe(ArtifactIndexSql.read, [
      identity.workspaceId,
      identity.identityId,
      identity.contextId ?? ProjectSettings.defaultContext,
      artifactId,
    ]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  return record;
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<unknown> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [
      ArtifactTransferLimits.namespace,
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ].join(Text.colon),
  ]);
  const previous = ArtifactTransferReplayRowsSchema.parse(
    await transaction.unsafe(ArtifactTransferSql.replay, [
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ]),
  )[0];
  if (!previous) return null;
  if (previous.digest !== digest(request))
    throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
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
  await transaction.unsafe(ArtifactTransferSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
