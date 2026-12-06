export const EventSettings = {
  cursorPattern: /^(0|[1-9][0-9]{0,18})$/,
  maximumCursor: 9223372036854775807n,
  initialCursor: "0",
  lockPrefix: "titan.events:",
  maximumPage: 100,
  pollMs: 1000,
  lifetimeMs: 60000,
  maximumStreams: 32,
  accept: "accept",
  objectType: "object",
  abort: "abort",
  media: "text/event-stream",
  lastEventId: "last-event-id",
  contentType: "content-type",
  cacheControl: "cache-control",
  noStore: "no-store",
  heartbeat: ": keepalive\n\n",
  failed: 'event: error\ndata: {"error":"STREAM_CLOSED"}\n\n',
} as const;

export const EventSql = {
  read: `WITH event_window AS (
    SELECT * FROM titan_event WHERE workspace_id=$1 AND sequence>$2::bigint
    ORDER BY sequence LIMIT $4
  ), visible AS (
    SELECT e.sequence,jsonb_build_object('sequence',e.sequence::text,'workspaceId',e.workspace_id,
      'authorId',e.identity_id,'action',e.action,'entryId',e.entry_id,'revision',e.revision) AS event
    FROM event_window e
    JOIN titan_catalog c ON c.workspace_id=e.workspace_id AND c.id=e.entry_id
    JOIN titan_catalog_revision r ON r.workspace_id=e.workspace_id AND r.entry_id=e.entry_id AND r.revision=e.revision
    WHERE titan_can_read_context(c.workspace_id,c.id,r.revision,$3::uuid,$5::uuid)
  ) SELECT jsonb_build_object(
    'events',COALESCE((SELECT jsonb_agg(event ORDER BY sequence) FROM visible),'[]'::jsonb),
    'cursor',COALESCE((SELECT max(sequence)::text FROM event_window),$2::text)
  ) AS page`,
} as const;
