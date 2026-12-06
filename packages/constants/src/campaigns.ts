export const CampaignState = {
  draft: "draft",
  active: "active",
  paused: "paused",
  accepted: "accepted",
  stopped: "stopped",
} as const;
export const CampaignStates = [
  CampaignState.draft,
  CampaignState.active,
  CampaignState.paused,
  CampaignState.accepted,
  CampaignState.stopped,
] as const;
export const CampaignControlAction = {
  pause: "pause",
  resume: "resume",
  stop: "stop",
} as const;
export const CampaignControlActions = [
  CampaignControlAction.pause,
  CampaignControlAction.resume,
  CampaignControlAction.stop,
] as const;
export const ReservationAction = {
  reserve: "reserve",
  settle: "settle",
  release: "release",
} as const;
export const ReservationActions = [
  ReservationAction.reserve,
  ReservationAction.settle,
  ReservationAction.release,
] as const;
export const ReservationState = {
  reserved: "reserved",
  settled: "settled",
  released: "released",
  reconciled: "reconciled",
} as const;
export const ReservationStates = [
  ReservationState.reserved,
  ReservationState.settled,
  ReservationState.released,
  ReservationState.reconciled,
] as const;
export const CampaignOperations = {
  create: "campaigns.create",
  update: "campaigns.update",
  approve: "campaigns.approve",
  reserve: "campaigns.reserve",
  control: "campaigns.control",
  decide: "campaigns.decide",
  read: "campaigns.read",
  list: "campaigns.list",
} as const;
export const CampaignTools = {
  [CampaignOperations.create]: "campaigns_create",
  [CampaignOperations.update]: "campaigns_update",
  [CampaignOperations.approve]: "campaigns_approve",
  [CampaignOperations.reserve]: "campaigns_reserve",
  [CampaignOperations.control]: "campaigns_control",
  [CampaignOperations.decide]: "campaigns_decide",
  [CampaignOperations.read]: "campaigns_read",
  [CampaignOperations.list]: "campaigns_list",
} as const;
export const CampaignLimits = {
  rules: 32,
  checks: 32,
  participants: 32,
  approvals: 64,
  reservations: 128,
  budget: 1000000,
  view: "campaigns",
  href: "/dashboard?view=campaigns",
  idQuery: "&id=",
} as const;
export const CampaignSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_campaign (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    state text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_campaign_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));
    CREATE INDEX IF NOT EXISTS titan_campaign_owner ON titan_campaign(workspace_id,owner_id,id);`,
  create: `INSERT INTO titan_campaign(workspace_id,id,owner_id,revision,state,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  update: `UPDATE titan_campaign SET revision=$3,state=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_campaign WHERE workspace_id=$1 AND id=$2
    AND (owner_id=$3 OR record->'participants' ? $3::text) FOR UPDATE`,
  list: `SELECT record FROM titan_campaign WHERE workspace_id=$1
    AND (owner_id=$2 OR record->'participants' ? $2::text)
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  replay: `SELECT digest,response FROM titan_campaign_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_campaign_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
