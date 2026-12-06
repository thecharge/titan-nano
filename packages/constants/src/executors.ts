export const ExecutorBackend = {
  codex: "codex",
  claude: "claude",
  antigravity: "antigravity",
  opencode: "opencode",
  t3code: "t3code",
  custom: "custom",
} as const;
export const ExecutorBackends = [
  ExecutorBackend.codex,
  ExecutorBackend.claude,
  ExecutorBackend.antigravity,
  ExecutorBackend.opencode,
  ExecutorBackend.t3code,
  ExecutorBackend.custom,
] as const;
export const ExecutorStatus = {
  online: "online",
  offline: "offline",
} as const;
export const ExecutorStatuses = [ExecutorStatus.online, ExecutorStatus.offline] as const;
export const ExecutorJobState = {
  queued: "queued",
  claimed: "claimed",
  completed: "completed",
  failed: "failed",
  uncertain: "uncertain",
  invalidated: "invalidated",
} as const;
export const ExecutorJobStates = [
  ExecutorJobState.queued,
  ExecutorJobState.claimed,
  ExecutorJobState.completed,
  ExecutorJobState.failed,
  ExecutorJobState.uncertain,
  ExecutorJobState.invalidated,
] as const;
export const ExecutorOperations = {
  register: "executors.register",
  enqueue: "executors.enqueue",
  claim: "executors.claim",
  checkpoint: "executors.checkpoint",
  complete: "executors.complete",
  reconcile: "executors.reconcile",
  list: "executors.list",
} as const;
export const ExecutorTools = {
  [ExecutorOperations.register]: "executors_register",
  [ExecutorOperations.enqueue]: "executors_enqueue",
  [ExecutorOperations.claim]: "executors_claim",
  [ExecutorOperations.checkpoint]: "executors_checkpoint",
  [ExecutorOperations.complete]: "executors_complete",
  [ExecutorOperations.reconcile]: "executors_reconcile",
  [ExecutorOperations.list]: "executors_list",
} as const;
export const ExecutorLimits = {
  view: "executors",
  href: "/dashboard?view=executors",
  maxCapabilities: 32,
  maxGrants: 32,
  maxFileClaims: 32,
  maxEvidence: 32,
  defaultLeaseMs: 60000,
  maxLeaseMs: 600000,
} as const;
export const ExecutorSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_executor (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    status text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_executor_job (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
      state text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_executor_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  executorUpsert: `INSERT INTO titan_executor(workspace_id,id,owner_id,revision,status,record)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)
    ON CONFLICT (workspace_id,id) DO UPDATE SET revision=EXCLUDED.revision,status=EXCLUDED.status,record=EXCLUDED.record`,
  executorRead: `SELECT record FROM titan_executor WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  executorList: `SELECT record FROM titan_executor WHERE workspace_id=$1 ORDER BY id LIMIT $2`,
  jobCreate: `INSERT INTO titan_executor_job(workspace_id,id,owner_id,revision,state,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  jobUpdate: `UPDATE titan_executor_job SET revision=$3,state=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  jobRead: `SELECT record FROM titan_executor_job WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  jobActiveClaims: `SELECT record FROM titan_executor_job WHERE workspace_id=$1 AND state='claimed' FOR UPDATE`,
  jobByExecutor: `SELECT record FROM titan_executor_job WHERE workspace_id=$1 AND state IN ('claimed','queued') FOR UPDATE`,
  jobList: `SELECT record FROM titan_executor_job WHERE workspace_id=$1 ORDER BY id LIMIT $2`,
  replay: `SELECT digest,response FROM titan_executor_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_executor_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
