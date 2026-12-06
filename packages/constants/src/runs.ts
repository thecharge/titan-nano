export const RunState = {
  queued: "queued",
  running: "running",
  reported: "awaiting-review",
  accepted: "accepted",
  blocked: "blocked",
  failed: "failed",
  cancelled: "cancelled",
} as const;
export const StepState = {
  cancelled: "cancelled",
  queued: "queued",
  running: "running",
  waiting: "waiting",
  submitted: "submitted",
  challenged: "challenged",
  revising: "revising",
  accepted: "accepted",
  blocked: "blocked",
  reported: "reported",
  failed: "failed",
} as const;
export const ChallengeVerdict = {
  passed: "passed",
  refuted: "refuted",
} as const;
export const ChallengeVerdicts = [ChallengeVerdict.passed, ChallengeVerdict.refuted] as const;
export const ArbitrationDecision = {
  accept: "accept",
  revise: "revise",
  block: "block",
} as const;
export const ArbitrationDecisions = [
  ArbitrationDecision.accept,
  ArbitrationDecision.revise,
  ArbitrationDecision.block,
] as const;
export const HelperRequestState = {
  open: "open",
  answered: "answered",
} as const;
export const HelperRequestStates = [HelperRequestState.open, HelperRequestState.answered] as const;
export const PublicationState = {
  pendingAuthority: "pending_authority",
} as const;
export const ActiveRunStates = [RunState.queued, RunState.running] as const;
export const ClosedRunStates = [
  RunState.reported,
  RunState.accepted,
  RunState.blocked,
  RunState.failed,
  RunState.cancelled,
] as const;
export const ArbitrableRunStates = [
  RunState.queued,
  RunState.running,
  RunState.reported,
  RunState.blocked,
] as const;
export const ChallengeableStepStates = [
  StepState.submitted,
  StepState.challenged,
  StepState.reported,
] as const;
export const RevisableStepStates = [
  StepState.submitted,
  StepState.challenged,
  StepState.reported,
  StepState.blocked,
  StepState.accepted,
] as const;
export const WorkflowStepKind = {
  harness: "harness",
  component: "component",
  script: "script",
  template: "template",
} as const;
export const WorkflowStepKinds = [
  WorkflowStepKind.harness,
  WorkflowStepKind.component,
  WorkflowStepKind.script,
  WorkflowStepKind.template,
] as const;
export const RunOperations = {
  events: "runs.events",
  start: "runs.start",
  read: "runs.read",
  list: "runs.list",
  claim: "runs.claim",
  renew: "runs.renew",
  finish: "runs.finish",
  challenge: "runs.challenge",
  arbitrate: "runs.arbitrate",
  request: "runs.request",
  answer: "runs.answer",
  cancel: "runs.cancel",
  stop: "runs.stop",
  executeChain: "runs.execute_chain",
} as const;
export const RunTools = {
  [RunOperations.events]: "runs_events",
  [RunOperations.start]: "runs_start",
  [RunOperations.read]: "runs_read",
  [RunOperations.list]: "runs_list",
  [RunOperations.claim]: "runs_claim",
  [RunOperations.renew]: "runs_renew",
  [RunOperations.finish]: "runs_finish",
  [RunOperations.challenge]: "runs_challenge",
  [RunOperations.arbitrate]: "runs_arbitrate",
  [RunOperations.request]: "runs_request",
  [RunOperations.answer]: "runs_answer",
  [RunOperations.cancel]: "runs_cancel",
  [RunOperations.stop]: "runs_stop",
  [RunOperations.executeChain]: "runs_execute_chain",
} as const;
export const RunChainSettings = {
  harnessName: "titan-workflow-executor",
  jsonRpcVersion: "2.0",
  mcpToolMethod: "tools/call",
  acceptHeader: "accept",
  mcpAccept: "application/json, text/event-stream",
  stepPattern: /\{\{steps\.([a-zA-Z0-9_-]+)\.output\}\}/g,
  fieldPattern: /\{\{([a-zA-Z0-9_-]+)\}\}/g,
  maxMappingKeys: 16,
  maxMappingValue: 2048,
  defaultTimeoutMs: 10000,
  claimSuffix: ":claim",
  finishSuffix: ":finish",
  emptyJson: "{}",
} as const;
const RunResultCharacters = 16000;
export const RunLimits = {
  maximumBytes: 524288,
  finalBytes: 2 * 6 * RunResultCharacters + 1024,
  steps: 16,
  attempts: 3,
  leaseSeconds: 60,
  maximumLeaseSeconds: 300,
  requestDeadlineSeconds: 60,
  maximumRequestDeadlineSeconds: 300,
  participants: 32,
  challenges: 64,
  arbitrations: 64,
  requests: 32,
  command: 4096,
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
    AND (owner_id=$3 OR record->'participants' ? $3::text)
    AND COALESCE(record->>'projectId',record#>>'{workflow,content,access,projectId}')::uuid IS NOT DISTINCT FROM titan_selected_project(workspace_id,$3::uuid,$4::uuid)
    AND (COALESCE(record->>'projectId',record#>>'{workflow,content,access,projectId}') IS NULL OR titan_project_open(workspace_id,COALESCE(record->>'projectId',record#>>'{workflow,content,access,projectId}')::uuid,$3::uuid))
    FOR UPDATE`,
  list: `SELECT record FROM titan_run WHERE workspace_id=$1
    AND (owner_id=$2 OR record->'participants' ? $2::text)
    AND ($3::uuid IS NULL OR id>$3) AND ($4::text IS NULL OR record->>'state'=$4)
    AND COALESCE(record->>'projectId',record#>>'{workflow,content,access,projectId}')::uuid IS NOT DISTINCT FROM titan_selected_project(workspace_id,$2::uuid,$6::uuid)
    AND (COALESCE(record->>'projectId',record#>>'{workflow,content,access,projectId}') IS NULL OR titan_project_open(workspace_id,COALESCE(record->>'projectId',record#>>'{workflow,content,access,projectId}')::uuid,$2::uuid))
    AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(record->'inputs' || jsonb_build_array(record->'workflow')) AS pinned
      WHERE NOT titan_can_read_context(workspace_id,(pinned->>'id')::uuid,(pinned->>'revision')::integer,$2::uuid,$6::uuid))
    ORDER BY id LIMIT $5`,
  owned: `SELECT record FROM titan_run WHERE workspace_id=$1 AND id=$2 AND owner_id=$3 FOR UPDATE`,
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
  candidateDigest: "candidateDigest",
  requestId: "requestId",
  truth: "true",
  split: /\s+/,
  idQuery: "&id=",
  afterQuery: "&after=",
  separator: " / ",
} as const;

export const DashboardRunStyle = `.run-controls textarea{min-height:8rem;resize:vertical}.run-controls textarea[name="participants"]{min-height:5rem}.run-controls{display:grid;gap:1rem}`;
