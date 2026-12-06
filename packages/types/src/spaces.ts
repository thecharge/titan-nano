import {
  AccessRoles,
  BoardEntryKinds,
  Limits,
  SpaceLimits,
  SpaceOperations,
  SpaceTools,
  Text,
} from "@titan/constants";
import { z } from "zod";

export const ChannelAttachmentSchema = z.strictObject({
  id: z.uuid(),
  label: z.string().trim().min(1).max(Limits.title),
  digest: z.string().regex(Text.digestPattern),
});
export const ChannelReceiptSchema = z.strictObject({
  actorId: z.uuid(),
  sequence: z.string().regex(SpaceLimits.sequencePattern),
  time: z.int().nonnegative(),
  reviewAccepted: z.literal(false),
});
export const ChannelRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  members: z.array(z.uuid()).max(SpaceLimits.members),
  receipts: z.array(ChannelReceiptSchema).max(SpaceLimits.receipts),
});
export type ChannelRecord = z.infer<typeof ChannelRecordSchema>;
export const ChannelMessageSchema = z.strictObject({
  id: z.uuid(),
  sequence: z.string().regex(SpaceLimits.sequencePattern),
  authorId: z.uuid(),
  threadId: z.uuid().nullable(),
  body: z.string().trim().min(1).max(Limits.instructions),
  attachments: z.array(ChannelAttachmentSchema).max(SpaceLimits.attachments),
  time: z.int().nonnegative(),
});
export type ChannelMessage = z.infer<typeof ChannelMessageSchema>;
export const ChannelCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  members: z.array(z.uuid()).max(SpaceLimits.members).default([]),
});
export const ChannelPostSchema = z.strictObject({
  channelId: z.uuid(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  threadId: z.uuid().nullable().default(null),
  body: z.string().trim().min(1).max(Limits.instructions),
  attachments: z.array(ChannelAttachmentSchema).max(SpaceLimits.attachments).default([]),
});
export const ChannelReadSchema = z.strictObject({
  channelId: z.uuid(),
  after: z.string().regex(SpaceLimits.sequencePattern).default(SpaceLimits.initialSequence),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});
export const ChannelAckSchema = z.strictObject({
  channelId: z.uuid(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  sequence: z.string().regex(SpaceLimits.sequencePattern),
});
export const ChannelViewSchema = z.strictObject({
  channel: ChannelRecordSchema,
  messages: z.array(ChannelMessageSchema).max(Limits.page),
  cursor: z.string().regex(SpaceLimits.sequencePattern),
});
export type ChannelView = z.infer<typeof ChannelViewSchema>;

export const BoardEntrySchema = z.strictObject({
  id: z.uuid(),
  kind: z.enum(BoardEntryKinds),
  authorId: z.uuid(),
  authorRole: z.enum(AccessRoles),
  personaLabel: z.string().trim().min(1).max(Limits.title).nullable(),
  targetEntryId: z.uuid().nullable(),
  content: z.string().trim().min(1).max(Limits.instructions),
  candidateDigest: z.string().regex(Text.digestPattern).nullable(),
  independentReview: z.boolean(),
  time: z.int().nonnegative(),
});
export type BoardEntry = z.infer<typeof BoardEntrySchema>;
export const BoardRecordSchema = z.strictObject({
  id: z.uuid(),
  workspaceId: z.uuid(),
  ownerId: z.uuid(),
  revision: z.int().positive(),
  title: z.string().trim().min(1).max(Limits.title),
  specId: z.uuid().nullable(),
  members: z.array(z.uuid()).max(SpaceLimits.members),
  entries: z.array(BoardEntrySchema).max(SpaceLimits.entries),
});
export type BoardRecord = z.infer<typeof BoardRecordSchema>;
export const BoardCreateSchema = z.strictObject({
  requestKey: z.string().min(1).max(Limits.requestKey),
  title: z.string().trim().min(1).max(Limits.title),
  specId: z.uuid().nullable().default(null),
  members: z.array(z.uuid()).max(SpaceLimits.members).default([]),
});
export const BoardUpdateSchema = z.strictObject({
  id: z.uuid(),
  expectedRevision: z.int().positive(),
  requestKey: z.string().min(1).max(Limits.requestKey),
  kind: z.enum(BoardEntryKinds),
  personaLabel: z.string().trim().min(1).max(Limits.title).nullable().default(null),
  targetEntryId: z.uuid().nullable().default(null),
  content: z.string().trim().min(1).max(Limits.instructions),
  candidateDigest: z.string().regex(Text.digestPattern).nullable().default(null),
});
export const BoardReadSchema = z.strictObject({ id: z.uuid() });
export const BoardListSchema = z.strictObject({
  after: z.uuid().nullable().default(null),
  limit: z.int().positive().max(Limits.page).default(Limits.page),
});

export const ChannelResultSchema = z.strictObject({ result: ChannelRecordSchema });
export const ChannelMessageResultSchema = z.strictObject({ result: ChannelMessageSchema });
export const ChannelViewResultSchema = z.strictObject({ result: ChannelViewSchema });
export const BoardResultSchema = z.strictObject({ result: BoardRecordSchema });
export const BoardListResultSchema = z.strictObject({
  result: z.array(BoardRecordSchema).max(Limits.page),
});
export const ChannelRowsSchema = z.array(z.strictObject({ record: ChannelRecordSchema }));
export const ChannelSequenceRowsSchema = z.array(z.strictObject({ sequence: z.string() }));
export const ChannelMessageRowsSchema = z.array(
  z.strictObject({ sequence: z.string(), record: ChannelMessageSchema }),
);
export const BoardRowsSchema = z.array(z.strictObject({ record: BoardRecordSchema }));
export const SpaceReplayRowsSchema = z.array(
  z.strictObject({ digest: z.string(), response: z.unknown() }),
);

export const SpaceOperationSchemas = {
  [SpaceOperations.channelCreate]: {
    toolName: SpaceTools[SpaceOperations.channelCreate],
    input: ChannelCreateSchema,
    output: ChannelResultSchema,
  },
  [SpaceOperations.channelPost]: {
    toolName: SpaceTools[SpaceOperations.channelPost],
    input: ChannelPostSchema,
    output: ChannelMessageResultSchema,
  },
  [SpaceOperations.channelRead]: {
    toolName: SpaceTools[SpaceOperations.channelRead],
    input: ChannelReadSchema,
    output: ChannelViewResultSchema,
  },
  [SpaceOperations.channelAck]: {
    toolName: SpaceTools[SpaceOperations.channelAck],
    input: ChannelAckSchema,
    output: ChannelResultSchema,
  },
  [SpaceOperations.boardCreate]: {
    toolName: SpaceTools[SpaceOperations.boardCreate],
    input: BoardCreateSchema,
    output: BoardResultSchema,
  },
  [SpaceOperations.boardUpdate]: {
    toolName: SpaceTools[SpaceOperations.boardUpdate],
    input: BoardUpdateSchema,
    output: BoardResultSchema,
  },
  [SpaceOperations.boardRead]: {
    toolName: SpaceTools[SpaceOperations.boardRead],
    input: BoardReadSchema,
    output: BoardResultSchema,
  },
  [SpaceOperations.boardList]: {
    toolName: SpaceTools[SpaceOperations.boardList],
    input: BoardListSchema,
    output: BoardListResultSchema,
  },
} as const;
