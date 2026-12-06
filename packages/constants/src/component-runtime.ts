export const ComponentJobState = {
  completed: "completed",
  failed: "failed",
  uncertain: "uncertain",
  cancelled: "cancelled",
} as const;
export const ComponentJobStates = [
  ComponentJobState.completed,
  ComponentJobState.failed,
  ComponentJobState.uncertain,
  ComponentJobState.cancelled,
] as const;
export const ComponentRecoveryAction = {
  reconcile: "reconcile",
  retry: "retry",
  cancel: "cancel",
  resetCircuit: "reset_circuit",
} as const;
export const ComponentRecoveryActions = [
  ComponentRecoveryAction.reconcile,
  ComponentRecoveryAction.retry,
  ComponentRecoveryAction.cancel,
  ComponentRecoveryAction.resetCircuit,
] as const;
export const ComponentRuntimeOperations = {
  discover: "components.discover",
  invoke: "components.invoke",
  recover: "components.recover",
  jobs: "components.jobs",
  importPreview: "import.preview",
  importApply: "import.apply",
} as const;
export const ComponentRuntimeTools = {
  [ComponentRuntimeOperations.discover]: "components_discover",
  [ComponentRuntimeOperations.invoke]: "components_invoke",
  [ComponentRuntimeOperations.recover]: "components_recover",
  [ComponentRuntimeOperations.jobs]: "components_jobs",
  [ComponentRuntimeOperations.importPreview]: "import_preview",
  [ComponentRuntimeOperations.importApply]: "import_apply",
} as const;
export const ComponentRuntimeLimits = {
  view: "component-runtime",
  maxRetries: 3,
  circuitThreshold: 2,
  maxImportEntries: 64,
  supportedStorageVersion: 2,
  postMethod: "POST",
  contentTypeHeader: "content-type",
  jsonMime: "application/json",
  routeHeader: "x-titan-route",
  redactedSecret: "[REDACTED_SECRET_REF]",
} as const;
export const ComponentRuntimeSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_component_job (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    component_id uuid NOT NULL, component_revision integer NOT NULL CHECK(component_revision>0),
    actor_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    state text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_component_circuit (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), component_id uuid NOT NULL,
      failures integer NOT NULL DEFAULT 0, opened boolean NOT NULL DEFAULT false,
      PRIMARY KEY(workspace_id,component_id));
    CREATE TABLE IF NOT EXISTS titan_component_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));
    CREATE TABLE IF NOT EXISTS titan_import_entry (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), batch_key text NOT NULL,
      entry_key text NOT NULL, catalog_id uuid NOT NULL,
      PRIMARY KEY(workspace_id,batch_key,entry_key));`,
  jobCreate: `INSERT INTO titan_component_job(workspace_id,id,component_id,component_revision,actor_id,revision,state,record)
    VALUES ($1,$2,$3,$4,$5,1,$6,$7::jsonb)`,
  jobUpdate: `UPDATE titan_component_job SET revision=$3,state=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  jobRead: `SELECT record FROM titan_component_job WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  jobList: `SELECT record FROM titan_component_job WHERE workspace_id=$1
    AND actor_id=$2 AND ($3::uuid IS NULL OR component_id=$3)
    AND ($4::uuid IS NULL OR id>$4) ORDER BY id LIMIT $5`,
  circuitRead: `SELECT failures,opened FROM titan_component_circuit WHERE workspace_id=$1 AND component_id=$2`,
  circuitUpsert: `INSERT INTO titan_component_circuit(workspace_id,component_id,failures,opened)
    VALUES ($1,$2,$3,$4)
    ON CONFLICT (workspace_id,component_id) DO UPDATE SET failures=EXCLUDED.failures,opened=EXCLUDED.opened`,
  importRead: `SELECT entry_key AS "entryKey",catalog_id AS "catalogId"
    FROM titan_import_entry WHERE workspace_id=$1 AND batch_key=$2`,
  importSave: `INSERT INTO titan_import_entry(workspace_id,batch_key,entry_key,catalog_id)
    VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING`,
  replay: `SELECT digest,response FROM titan_component_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_component_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
