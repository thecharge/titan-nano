export const AsyncOpState = {
  queued: "queued",
  running: "running",
  succeeded: "succeeded",
  failed: "failed",
  cancelled: "cancelled",
} as const;
export const AsyncOpStates = [
  AsyncOpState.queued,
  AsyncOpState.running,
  AsyncOpState.succeeded,
  AsyncOpState.failed,
  AsyncOpState.cancelled,
] as const;
export const TerminalAsyncOpStates: ReadonlySet<string> = new Set([
  AsyncOpState.succeeded,
  AsyncOpState.failed,
  AsyncOpState.cancelled,
]);

export const StarterState = {
  installed: "installed",
  removed: "removed",
} as const;
export const StarterStates = [StarterState.installed, StarterState.removed] as const;

export const PlatformOperations = {
  operationStart: "platform.operation_start",
  operationUpdate: "platform.operation_update",
  operationStatus: "platform.operation_status",
  starterSync: "platform.starter_sync",
  starterEdit: "platform.starter_edit",
  starterRemove: "platform.starter_remove",
  starterReset: "platform.starter_reset",
  starterList: "platform.starter_list",
  controlManifest: "platform.control_manifest",
} as const;

export const PlatformTools = {
  [PlatformOperations.operationStart]: "platform_operation_start",
  [PlatformOperations.operationUpdate]: "platform_operation_update",
  [PlatformOperations.operationStatus]: "platform_operation_status",
  [PlatformOperations.starterSync]: "platform_starter_sync",
  [PlatformOperations.starterEdit]: "platform_starter_edit",
  [PlatformOperations.starterRemove]: "platform_starter_remove",
  [PlatformOperations.starterReset]: "platform_starter_reset",
  [PlatformOperations.starterList]: "platform_starter_list",
  [PlatformOperations.controlManifest]: "platform_control_manifest",
} as const;

export const PlatformLimits = {
  view: "platform",
  maxPayloadBytes: 4096,
  maxStarters: 64,
  maxProgress: 100,
} as const;

export const PlatformSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_async_operation (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
    id uuid NOT NULL,
    revision integer NOT NULL CHECK(revision>0),
    state text NOT NULL,
    record jsonb NOT NULL,
    PRIMARY KEY(workspace_id, id));
    CREATE TABLE IF NOT EXISTS titan_starter_manifest (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      starter_key text NOT NULL,
      revision integer NOT NULL CHECK(revision>0),
      state text NOT NULL,
      record jsonb NOT NULL,
      PRIMARY KEY(workspace_id, starter_key));
    CREATE TABLE IF NOT EXISTS titan_platform_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      identity_id uuid NOT NULL,
      operation text NOT NULL,
      request_key text NOT NULL,
      digest text NOT NULL,
      response jsonb NOT NULL,
      PRIMARY KEY(workspace_id, identity_id, operation, request_key));`,
  opRead: `SELECT record FROM titan_async_operation WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  opUpsert: `INSERT INTO titan_async_operation(workspace_id,id,revision,state,record)
    VALUES ($1,$2,$3,$4,$5::jsonb)
    ON CONFLICT (workspace_id,id) DO UPDATE SET revision=EXCLUDED.revision,state=EXCLUDED.state,record=EXCLUDED.record`,
  starterRead: `SELECT record FROM titan_starter_manifest WHERE workspace_id=$1 AND starter_key=$2 FOR UPDATE`,
  starterUpsert: `INSERT INTO titan_starter_manifest(workspace_id,starter_key,revision,state,record)
    VALUES ($1,$2,$3,$4,$5::jsonb)
    ON CONFLICT (workspace_id,starter_key) DO UPDATE SET revision=EXCLUDED.revision,state=EXCLUDED.state,record=EXCLUDED.record`,
  starterList: `SELECT record FROM titan_starter_manifest WHERE workspace_id=$1 ORDER BY starter_key LIMIT $2`,
  replay: `SELECT digest,response FROM titan_platform_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_platform_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
