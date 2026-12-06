export const ScriptLanguage = {
  python: "python",
  typescript: "typescript",
  javascript: "javascript",
  sql: "sql",
} as const;
export const ScriptExecutionStatus = {
  completed: "completed",
  failed: "failed",
  unavailable: "unavailable",
  timedOut: "timed_out",
} as const;
export const ScriptExecutionStatuses = [
  ScriptExecutionStatus.completed,
  ScriptExecutionStatus.failed,
  ScriptExecutionStatus.unavailable,
  ScriptExecutionStatus.timedOut,
] as const;
export const ScriptExecutionOperations = {
  profiles: "scripts.profiles",
  execute: "scripts.execute",
  history: "scripts.history",
} as const;
export const ScriptExecutionTools = {
  [ScriptExecutionOperations.profiles]: "scripts_profiles",
  [ScriptExecutionOperations.execute]: "scripts_execute",
  [ScriptExecutionOperations.history]: "scripts_history",
} as const;
export const ScriptExecutionLimits = {
  view: "scripts",
  maxTimeoutMs: 15000,
  defaultTimeoutMs: 5000,
  maxOutputBytes: 65536,
  maxInputBytes: 65536,
  pythonBin: "python3",
  pythonIsolatedFlag: "-I",
  pythonCodeFlag: "-c",
  bunBin: "bun",
  bunEvalFlag: "-e",
  sqlProfile: "postgres-read-only",
  envPath: "PATH",
  envHome: "HOME",
  envTmp: "TMPDIR",
  defaultPath: "/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin",
  defaultTmp: "/tmp",
  pipe: "pipe",
  readOnlyTx: "SET TRANSACTION READ ONLY",
  sqlSelectPattern: /^\s*SELECT\b/i,
  sqlWritePattern: /\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|GRANT|REVOKE|COPY)\b|;/i,
} as const;
export const ScriptExecutionSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_script_execution (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    script_id uuid NOT NULL, script_revision integer NOT NULL CHECK(script_revision>0),
    actor_id uuid NOT NULL, status text NOT NULL,
    record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_script_execution_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));
    CREATE INDEX IF NOT EXISTS titan_script_exec_script ON titan_script_execution(workspace_id,script_id,id);`,
  create: `INSERT INTO titan_script_execution(workspace_id,id,script_id,script_revision,actor_id,status,record)
    VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
  list: `SELECT record FROM titan_script_execution WHERE workspace_id=$1
    AND actor_id=$2 AND ($3::uuid IS NULL OR script_id=$3)
    AND ($4::uuid IS NULL OR id>$4) ORDER BY id LIMIT $5`,
  replay: `SELECT digest,response FROM titan_script_execution_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_script_execution_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
