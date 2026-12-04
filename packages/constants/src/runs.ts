export const RunState = {
  queued: "queued",
  running: "running",
  reported: "awaiting-review",
  failed: "failed",
  cancelled: "cancelled",
} as const;
export const StepState = {
  cancelled: "cancelled",
  queued: "queued",
  running: "running",
  reported: "reported",
  failed: "failed",
} as const;
export const ActiveRunStates = [RunState.queued, RunState.running] as const;
export const ClosedRunStates = [RunState.reported, RunState.failed, RunState.cancelled] as const;
export const RunOperations = {
  events: "runs.events",
  start: "runs.start",
  read: "runs.read",
  list: "runs.list",
  claim: "runs.claim",
  renew: "runs.renew",
  finish: "runs.finish",
  cancel: "runs.cancel",
} as const;
export const RunTools = {
  [RunOperations.events]: "runs_events",
  [RunOperations.start]: "runs_start",
  [RunOperations.read]: "runs_read",
  [RunOperations.list]: "runs_list",
  [RunOperations.claim]: "runs_claim",
  [RunOperations.renew]: "runs_renew",
  [RunOperations.finish]: "runs_finish",
  [RunOperations.cancel]: "runs_cancel",
} as const;
const RunResultCharacters = 16000;
export const RunLimits = {
  maximumBytes: 524288,
  finalBytes: 2 * 6 * RunResultCharacters + 1024,
  steps: 16,
  attempts: 3,
  leaseSeconds: 60,
  maximumLeaseSeconds: 300,
  participants: 32,
  output: RunResultCharacters,
  active: 128,
  events: 128,
  finalEvents: 1,
  inputs: 128,
  maximumRuntimeMs: 3600000,
  milliseconds: 1000,
  view: "runs",
  href: "/dashboard?view=runs",
} as const;
export const RunSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_run (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0), record jsonb NOT NULL,
    PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_run_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,request_key));
    CREATE INDEX IF NOT EXISTS titan_run_owner ON titan_run(workspace_id,owner_id,id);
    CREATE INDEX IF NOT EXISTS titan_run_active ON titan_run(workspace_id,owner_id)
      WHERE record->>'state' IN ('queued','running');`,
  read: `SELECT record FROM titan_run WHERE workspace_id=$1 AND id=$2
    AND (owner_id=$3 OR record->'participants' ? $3::text) FOR UPDATE`,
  list: `SELECT record FROM titan_run WHERE workspace_id=$1
    AND (owner_id=$2 OR record->'participants' ? $2::text)
    AND ($3::uuid IS NULL OR id>$3) AND ($4::text IS NULL OR record->>'state'=$4)
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(record->'inputs' || jsonb_build_array(record->'workflow')) AS pinned
      WHERE NOT titan_can_read(workspace_id,(pinned->>'id')::uuid,(pinned->>'revision')::integer,$2::uuid))
    ORDER BY id LIMIT $5`,
  capacity: `SELECT count(*)::integer AS count FROM titan_run WHERE workspace_id=$1
    AND owner_id=$2 AND record->>'state' IN ('queued','running')`,
  create: `INSERT INTO titan_run(workspace_id,id,owner_id,revision,record) VALUES ($1,$2,$3,1,$4::jsonb)`,
  update: `UPDATE titan_run SET revision=$3,record=$4::jsonb WHERE workspace_id=$1 AND id=$2`,
  requestRead: `SELECT digest,response FROM titan_run_request WHERE workspace_id=$1 AND identity_id=$2 AND request_key=$3`,
  requestSave: `INSERT INTO titan_run_request(workspace_id,identity_id,request_key,digest,response) VALUES ($1,$2,$3,$4,$5::jsonb)`,
} as const;

export const RunField = {
  view: "view",
  id: "id",
  revision: "expectedRevision",
  requestKey: "requestKey",
  step: "step",
  sessionId: "sessionId",
  token: "token",
  truth: "true",
  split: /\s+/,
  idQuery: "&id=",
  afterQuery: "&after=",
  separator: " / ",
} as const;

export const DashboardRunStyle = `.run-controls textarea{min-height:8rem;resize:vertical}.run-controls textarea[name="participants"]{min-height:5rem}.run-controls{display:grid;gap:1rem}`;
