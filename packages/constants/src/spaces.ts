export const BoardEntryKind = {
  hypothesis: "hypothesis",
  question: "question",
  decision: "decision",
  evidence: "evidence",
  challenge: "challenge",
  dispute: "dispute",
} as const;
export const BoardEntryKinds = [
  BoardEntryKind.hypothesis,
  BoardEntryKind.question,
  BoardEntryKind.decision,
  BoardEntryKind.evidence,
  BoardEntryKind.challenge,
  BoardEntryKind.dispute,
] as const;
export const SpaceOperations = {
  channelCreate: "channels.create",
  channelPost: "channels.post",
  channelRead: "channels.read",
  channelAck: "channels.ack",
  boardCreate: "boards.create",
  boardUpdate: "boards.update",
  boardRead: "boards.read",
  boardList: "boards.list",
} as const;
export const SpaceTools = {
  [SpaceOperations.channelCreate]: "channels_create",
  [SpaceOperations.channelPost]: "channels_post",
  [SpaceOperations.channelRead]: "channels_read",
  [SpaceOperations.channelAck]: "channels_ack",
  [SpaceOperations.boardCreate]: "boards_create",
  [SpaceOperations.boardUpdate]: "boards_update",
  [SpaceOperations.boardRead]: "boards_read",
  [SpaceOperations.boardList]: "boards_list",
} as const;
export const SpaceLimits = {
  members: 64,
  attachments: 16,
  entries: 128,
  receipts: 128,
  initialSequence: "0",
  sequencePattern: /^\d+$/,
  view: "boards",
  href: "/dashboard?view=boards",
  idQuery: "&id=",
} as const;
export const SpaceSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_channel (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_channel_message (
      sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), channel_id uuid NOT NULL,
      id uuid NOT NULL, record jsonb NOT NULL,
      FOREIGN KEY (workspace_id, channel_id) REFERENCES titan_channel(workspace_id,id));
    CREATE INDEX IF NOT EXISTS titan_channel_message_order
      ON titan_channel_message(workspace_id,channel_id,sequence);
    CREATE TABLE IF NOT EXISTS titan_board (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
      record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_space_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  channelCreate: `INSERT INTO titan_channel(workspace_id,id,owner_id,revision,record)
    VALUES ($1,$2,$3,1,$4::jsonb)`,
  channelUpdate: `UPDATE titan_channel SET revision=$3,record=$4::jsonb WHERE workspace_id=$1 AND id=$2`,
  channelRead: `SELECT record FROM titan_channel WHERE workspace_id=$1 AND id=$2
    AND (owner_id=$3 OR record->'members' ? $3::text) FOR UPDATE`,
  messageCreate: `INSERT INTO titan_channel_message(workspace_id,channel_id,id,record)
    VALUES ($1,$2,$3,$4::jsonb) RETURNING sequence::text AS sequence`,
  messageList: `SELECT sequence::text AS sequence, record FROM titan_channel_message
    WHERE workspace_id=$1 AND channel_id=$2 AND sequence>$3::bigint
    ORDER BY sequence ASC LIMIT $4`,
  boardCreate: `INSERT INTO titan_board(workspace_id,id,owner_id,revision,record)
    VALUES ($1,$2,$3,1,$4::jsonb)`,
  boardUpdate: `UPDATE titan_board SET revision=$3,record=$4::jsonb WHERE workspace_id=$1 AND id=$2`,
  boardRead: `SELECT record FROM titan_board WHERE workspace_id=$1 AND id=$2
    AND (owner_id=$3 OR record->'members' ? $3::text) FOR UPDATE`,
  boardList: `SELECT record FROM titan_board WHERE workspace_id=$1
    AND (owner_id=$2 OR record->'members' ? $2::text)
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  replay: `SELECT digest,response FROM titan_space_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_space_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
