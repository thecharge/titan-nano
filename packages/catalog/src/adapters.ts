import { createHmac, timingSafeEqual } from "node:crypto";
import {
  AdapterLimits,
  AdapterOperations,
  AdapterSql,
  CatalogSql,
  ErrorCode,
  Text,
} from "@titan/constants";
import { AdapterMessages, CatalogMessages } from "@titan/messages";
import {
  type AdapterConnectionRecord,
  AdapterConnectionRecordSchema,
  AdapterConnectionRowsSchema,
  AdapterDispatchInputSchema,
  type AdapterDispatchOutcome,
  AdapterDispatchOutcomeSchema,
  type AdapterEventRecord,
  AdapterEventRecordSchema,
  AdapterEventRowsSchema,
  type AdapterHttpSender,
  AdapterListSchema,
  type AdapterPublicConnection,
  AdapterPublicConnectionSchema,
  AdapterRegisterSchema,
  AdapterReplayRowsSchema,
  AdapterRotateTokenSchema,
  AdapterWebhookIngestSchema,
  type Database,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class AdapterStore {
  constructor(private readonly database: Database) {}

  async register(caller: Identity, input: unknown): Promise<AdapterPublicConnection> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AdapterRegisterSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AdapterOperations.register,
        request.requestKey,
        request,
      );
      if (previous !== null) return AdapterPublicConnectionSchema.parse(previous);
      const record = AdapterConnectionRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        revision: 1,
        provider: request.provider,
        name: request.name,
        instanceUrl: request.instanceUrl,
        declaredVersion: request.declaredVersion,
        deliveryMode: request.deliveryMode,
        webhookSecret: request.webhookSecret,
        accessToken: request.accessToken,
        tokenExpiresAt: request.tokenExpiresAt,
        revoked: false,
        scopes: [...new Set(request.scopes)],
        actorMap: request.actorMap,
      });
      await saveConnection(transaction, identity, record);
      const redacted = redactConnection(record);
      await saveRequest(
        transaction,
        identity,
        AdapterOperations.register,
        request.requestKey,
        request,
        redacted,
      );
      return redacted;
    });
  }

  async rotateToken(caller: Identity, input: unknown): Promise<AdapterPublicConnection> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AdapterRotateTokenSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AdapterOperations.rotateToken,
        request.requestKey,
        request,
      );
      if (previous !== null) return AdapterPublicConnectionSchema.parse(previous);
      const current = await loadConnection(transaction, identity, request.connectionId);
      if (current.revision !== request.expectedRevision) conflict();
      const updated = AdapterConnectionRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        accessToken: request.accessToken ?? current.accessToken,
        tokenExpiresAt: request.tokenExpiresAt ?? current.tokenExpiresAt,
        revoked: request.revoked ?? current.revoked,
        scopes: request.scopes !== null ? [...new Set(request.scopes)] : current.scopes,
      });
      await saveConnection(transaction, identity, updated);
      const redacted = redactConnection(updated);
      await saveRequest(
        transaction,
        identity,
        AdapterOperations.rotateToken,
        request.requestKey,
        request,
        redacted,
      );
      return redacted;
    });
  }

  async webhookIngest(caller: Identity, input: unknown): Promise<AdapterEventRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AdapterWebhookIngestSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AdapterOperations.webhookIngest,
        request.requestKey,
        request,
      );
      if (previous !== null) return AdapterEventRecordSchema.parse(previous);
      const connection = await loadConnection(transaction, identity, request.connectionId);
      const now = request.nowMs ?? Date.now();
      if (connection.revoked || now >= connection.tokenExpiresAt)
        throw new CatalogError(ErrorCode.denied, AdapterMessages.revokedOrExpired);
      if (connection.instanceUrl !== request.instanceUrl)
        throw new CatalogError(ErrorCode.denied, AdapterMessages.instanceMismatch);
      if (!verifyHmac(connection.webhookSecret, request.rawPayload, request.signatureHex))
        throw new CatalogError(ErrorCode.denied, AdapterMessages.badSignature);
      const mappedMemberId = connection.actorMap[request.externalActor] ?? null;
      if (request.requireMappedActor && mappedMemberId === null)
        throw new CatalogError(ErrorCode.denied, AdapterMessages.unmappedActor);
      const existing = AdapterEventRowsSchema.parse(
        await transaction.unsafe(AdapterSql.eventRead, [
          identity.workspaceId,
          connection.id,
          request.deliveryId,
        ]),
      )[0]?.record;
      const event = existing
        ? AdapterEventRecordSchema.parse({ ...existing, duplicate: true })
        : AdapterEventRecordSchema.parse({
            connectionId: connection.id,
            provider: connection.provider,
            deliveryId: request.deliveryId,
            instanceUrl: request.instanceUrl,
            externalActor: request.externalActor,
            mappedMemberId,
            threadKey: request.threadKey,
            payloadSummary: request.rawPayload,
            duplicate: false,
          });
      if (!existing) {
        await transaction.unsafe(AdapterSql.eventInsert, [
          identity.workspaceId,
          connection.id,
          event.deliveryId,
          event,
        ]);
      }
      await saveRequest(
        transaction,
        identity,
        AdapterOperations.webhookIngest,
        request.requestKey,
        request,
        event,
      );
      return event;
    });
  }

  async dispatch(
    caller: Identity,
    input: unknown,
    sender: AdapterHttpSender,
  ): Promise<AdapterDispatchOutcome> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AdapterDispatchInputSchema.parse(input);
    const prepared = await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AdapterOperations.dispatch,
        request.requestKey,
        request,
      );
      if (previous !== null)
        return { cached: AdapterDispatchOutcomeSchema.parse(previous), connection: null };
      const connection = await loadConnection(transaction, identity, request.connectionId);
      const now = request.nowMs ?? Date.now();
      if (connection.revoked || now >= connection.tokenExpiresAt)
        throw new CatalogError(ErrorCode.denied, AdapterMessages.revokedOrExpired);
      if (!connection.scopes.includes(request.requiredScope))
        throw new CatalogError(ErrorCode.denied, AdapterMessages.missingScope);
      return { cached: null, connection };
    });
    if (prepared.cached !== null) return prepared.cached;
    const outcome = await sender(prepared.connection, request);
    return this.database.begin(async (transaction) => {
      await saveRequest(
        transaction,
        identity,
        AdapterOperations.dispatch,
        request.requestKey,
        request,
        outcome,
      );
      return outcome;
    });
  }

  async list(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AdapterListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const connections = AdapterConnectionRowsSchema.parse(
        await transaction.unsafe(AdapterSql.connList, [identity.workspaceId, request.limit]),
      ).map((row) => redactConnection(row.record));
      const events = AdapterEventRowsSchema.parse(
        await transaction.unsafe(AdapterSql.eventList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
      return { connections, events };
    });
  }
}

function verifyHmac(secret: string, payload: string, providedHex: string): boolean {
  const expected = createHmac(AdapterLimits.hmacAlgorithm, secret).update(payload).digest();
  const provided = Buffer.from(providedHex, AdapterLimits.hex);
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(expected, provided);
}

function redactConnection(record: AdapterConnectionRecord): AdapterPublicConnection {
  const { webhookSecret: _secret, accessToken: _token, ...publicPart } = record;
  return AdapterPublicConnectionSchema.parse(publicPart);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadConnection(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<AdapterConnectionRecord> {
  const record = AdapterConnectionRowsSchema.parse(
    await transaction.unsafe(AdapterSql.connRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, AdapterMessages.missing);
  return record;
}

async function saveConnection(
  transaction: Transaction,
  identity: Identity,
  record: AdapterConnectionRecord,
): Promise<void> {
  await transaction.unsafe(AdapterSql.connUpsert, [
    identity.workspaceId,
    record.id,
    record.revision,
    record.provider,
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
    [AdapterLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = AdapterReplayRowsSchema.parse(
    await transaction.unsafe(AdapterSql.replay, [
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
  await transaction.unsafe(AdapterSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
