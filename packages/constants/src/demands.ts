export const DemandState = {
  agreed: "agreed",
  active: "active",
  accepted: "accepted",
  published: "published",
  verified: "verified",
} as const;
export const DemandStates = [
  DemandState.agreed,
  DemandState.active,
  DemandState.accepted,
  DemandState.published,
  DemandState.verified,
] as const;
export const ReleaseStage = {
  pending: "pending",
  approved: "approved",
  deployed: "deployed",
  verified: "verified",
} as const;
export const ReleaseStages = [
  ReleaseStage.pending,
  ReleaseStage.approved,
  ReleaseStage.deployed,
  ReleaseStage.verified,
] as const;
export const DemandOperations = {
  create: "demands.create",
  dispatch: "demands.dispatch",
  packet: "demands.packet",
  release: "demands.release",
  read: "demands.read",
  list: "demands.list",
} as const;
export const DemandTools = {
  [DemandOperations.create]: "demands_create",
  [DemandOperations.dispatch]: "demands_dispatch",
  [DemandOperations.packet]: "demands_packet",
  [DemandOperations.release]: "demands_release",
  [DemandOperations.read]: "demands_read",
  [DemandOperations.list]: "demands_list",
} as const;
export const DemandLimits = {
  view: "demands",
  maxTurns: 32,
  maxChecks: 32,
  maxParticipants: 32,
} as const;
export const DemandSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_demand (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    state text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_demand_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  create: `INSERT INTO titan_demand(workspace_id,id,owner_id,revision,state,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  update: `UPDATE titan_demand SET revision=$3,state=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_demand WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  list: `SELECT record FROM titan_demand WHERE workspace_id=$1
    AND (owner_id=$2 OR record->'participants' ? $2::text)
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  replay: `SELECT digest,response FROM titan_demand_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_demand_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
