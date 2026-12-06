export const DirectiveKind = {
  steer: "steer",
  pause: "pause",
  resume: "resume",
  stop: "stop",
  redirect: "redirect",
  changePriority: "change_priority",
  reassign: "reassign",
  requestReview: "request_review",
  recalibrate: "recalibrate",
} as const;
export const DirectiveKinds = [
  DirectiveKind.steer,
  DirectiveKind.pause,
  DirectiveKind.resume,
  DirectiveKind.stop,
  DirectiveKind.redirect,
  DirectiveKind.changePriority,
  DirectiveKind.reassign,
  DirectiveKind.requestReview,
  DirectiveKind.recalibrate,
] as const;
export const DirectiveState = {
  requested: "requested",
  acknowledged: "acknowledged",
  applied: "applied",
} as const;
export const DirectiveStates = [
  DirectiveState.requested,
  DirectiveState.acknowledged,
  DirectiveState.applied,
] as const;
export const SteeringOperations = {
  open: "steering.open",
  direct: "steering.direct",
  ack: "steering.ack",
  inspect: "steering.inspect",
  list: "steering.list",
} as const;
export const SteeringTools = {
  [SteeringOperations.open]: "steering_open",
  [SteeringOperations.direct]: "steering_direct",
  [SteeringOperations.ack]: "steering_ack",
  [SteeringOperations.inspect]: "steering_inspect",
  [SteeringOperations.list]: "steering_list",
} as const;
export const SteeringLimits = {
  participants: 32,
  directives: 128,
  steps: 32,
  affected: 64,
  view: "steering",
  href: "/dashboard?view=steering",
  idQuery: "&id=",
} as const;
export const SteeringSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_steering (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_steering_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  create: `INSERT INTO titan_steering(workspace_id,id,owner_id,revision,record)
    VALUES ($1,$2,$3,1,$4::jsonb)`,
  update: `UPDATE titan_steering SET revision=$3,record=$4::jsonb WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_steering WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  list: `SELECT record FROM titan_steering WHERE workspace_id=$1
    AND (owner_id=$2 OR record->'participants' ? $2::text)
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  replay: `SELECT digest,response FROM titan_steering_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_steering_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
