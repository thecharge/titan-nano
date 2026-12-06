import {
  BoardEntryKind,
  CatalogSql,
  ErrorCode,
  SpaceLimits,
  SpaceOperations,
  SpaceSql,
  Text,
} from "@titan/constants";
import { CatalogMessages, SpaceMessages } from "@titan/messages";
import {
  BoardCreateSchema,
  BoardListSchema,
  BoardReadSchema,
  type BoardRecord,
  BoardRecordSchema,
  BoardRowsSchema,
  BoardUpdateSchema,
  ChannelAckSchema,
  ChannelCreateSchema,
  type ChannelMessage,
  ChannelMessageRowsSchema,
  ChannelMessageSchema,
  ChannelPostSchema,
  ChannelReadSchema,
  type ChannelRecord,
  ChannelRecordSchema,
  ChannelRowsSchema,
  ChannelSequenceRowsSchema,
  type ChannelView,
  ChannelViewSchema,
  type Database,
  type Identity,
  RequestIdentitySchema,
  SpaceReplayRowsSchema,
  type Transaction,
} from "@titan/types";
import { authorize, currentMember } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class SpaceStore {
  constructor(private readonly database: Database) {}

  async createChannel(caller: Identity, input: unknown): Promise<ChannelRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ChannelCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpaceOperations.channelCreate,
        request.requestKey,
        request,
      );
      if (previous !== null) return ChannelRecordSchema.parse(previous);
      const record = ChannelRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        title: request.title,
        members: [...new Set([identity.identityId, ...request.members])],
        receipts: [],
      });
      await transaction.unsafe(SpaceSql.channelCreate, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpaceOperations.channelCreate,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async postChannel(caller: Identity, input: unknown): Promise<ChannelMessage> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ChannelPostSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpaceOperations.channelPost,
        request.requestKey,
        request,
      );
      if (previous !== null) return ChannelMessageSchema.parse(previous);
      await loadChannel(transaction, identity, request.channelId);
      const id = crypto.randomUUID();
      const draft = ChannelMessageSchema.parse({
        id,
        sequence: SpaceLimits.initialSequence,
        authorId: identity.identityId,
        threadId: request.threadId,
        body: request.body,
        attachments: request.attachments,
        time: Date.now(),
      });
      const inserted = ChannelSequenceRowsSchema.parse(
        await transaction.unsafe(SpaceSql.messageCreate, [
          identity.workspaceId,
          request.channelId,
          id,
          draft,
        ]),
      )[0];
      const saved = ChannelMessageSchema.parse({
        ...draft,
        sequence: inserted?.sequence ?? SpaceLimits.initialSequence,
      });
      await saveRequest(
        transaction,
        identity,
        SpaceOperations.channelPost,
        request.requestKey,
        request,
        saved,
      );
      return saved;
    });
  }

  async readChannel(caller: Identity, input: unknown): Promise<ChannelView> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ChannelReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const channel = await loadChannel(transaction, identity, request.channelId);
      const rows = ChannelMessageRowsSchema.parse(
        await transaction.unsafe(SpaceSql.messageList, [
          identity.workspaceId,
          channel.id,
          request.after,
          request.limit,
        ]),
      );
      const messages = rows.map((row) => ({ ...row.record, sequence: row.sequence }));
      const cursor = messages.at(-1)?.sequence ?? request.after;
      return ChannelViewSchema.parse({ channel, messages, cursor });
    });
  }

  async ackChannel(caller: Identity, input: unknown): Promise<ChannelRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ChannelAckSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const previous = await replay(
        transaction,
        identity,
        SpaceOperations.channelAck,
        request.requestKey,
        request,
      );
      if (previous !== null) return ChannelRecordSchema.parse(previous);
      const channel = await loadChannel(transaction, identity, request.channelId);
      if (channel.receipts.length >= SpaceLimits.receipts) conflict();
      const updated = ChannelRecordSchema.parse({
        ...channel,
        revision: channel.revision + 1,
        receipts: [
          ...channel.receipts,
          {
            actorId: identity.identityId,
            sequence: request.sequence,
            time: Date.now(),
            reviewAccepted: false,
          },
        ],
      });
      await transaction.unsafe(SpaceSql.channelUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpaceOperations.channelAck,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async createBoard(caller: Identity, input: unknown): Promise<BoardRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BoardCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        SpaceOperations.boardCreate,
        request.requestKey,
        request,
      );
      if (previous !== null) return BoardRecordSchema.parse(previous);
      const record = BoardRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        title: request.title,
        specId: request.specId,
        members: [...new Set([identity.identityId, ...request.members])],
        entries: [],
      });
      await transaction.unsafe(SpaceSql.boardCreate, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpaceOperations.boardCreate,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async updateBoard(caller: Identity, input: unknown): Promise<BoardRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BoardUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const role = await currentMember(transaction, identity);
      const previous = await replay(
        transaction,
        identity,
        SpaceOperations.boardUpdate,
        request.requestKey,
        request,
      );
      if (previous !== null) return BoardRecordSchema.parse(previous);
      const board = await loadBoard(transaction, identity, request.id);
      if (
        board.revision !== request.expectedRevision ||
        board.entries.length >= SpaceLimits.entries
      )
        conflict();
      const target = request.targetEntryId
        ? board.entries.find((entry) => entry.id === request.targetEntryId)
        : undefined;
      const isChallenge =
        request.kind === BoardEntryKind.challenge || request.kind === BoardEntryKind.dispute;
      const independentReview =
        isChallenge && target !== undefined && target.authorId !== identity.identityId;
      const updated = BoardRecordSchema.parse({
        ...board,
        revision: board.revision + 1,
        entries: [
          ...board.entries,
          {
            id: crypto.randomUUID(),
            kind: request.kind,
            authorId: identity.identityId,
            authorRole: role,
            personaLabel: request.personaLabel,
            targetEntryId: request.targetEntryId,
            content: request.content,
            candidateDigest: request.candidateDigest,
            independentReview,
            time: Date.now(),
          },
        ],
      });
      await transaction.unsafe(SpaceSql.boardUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        SpaceOperations.boardUpdate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async readBoard(caller: Identity, input: unknown): Promise<BoardRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BoardReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadBoard(transaction, identity, request.id);
    });
  }

  async listBoards(caller: Identity, input: unknown): Promise<BoardRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = BoardListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return BoardRowsSchema.parse(
        await transaction.unsafe(SpaceSql.boardList, [
          identity.workspaceId,
          identity.identityId,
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

async function loadChannel(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<ChannelRecord> {
  const record = ChannelRowsSchema.parse(
    await transaction.unsafe(SpaceSql.channelRead, [identity.workspaceId, id, identity.identityId]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, SpaceMessages.missing);
  return record;
}

async function loadBoard(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<BoardRecord> {
  const record = BoardRowsSchema.parse(
    await transaction.unsafe(SpaceSql.boardRead, [identity.workspaceId, id, identity.identityId]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, SpaceMessages.missing);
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
    [SpaceLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = SpaceReplayRowsSchema.parse(
    await transaction.unsafe(SpaceSql.replay, [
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
  await transaction.unsafe(SpaceSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
