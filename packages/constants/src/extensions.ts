export const ExtensionProvider = {
  custom: "custom",
  github: "github",
  gitlab: "gitlab",
  jira: "jira",
  slack: "slack",
} as const;
export const ExtensionProviders = [
  ExtensionProvider.custom,
  ExtensionProvider.github,
  ExtensionProvider.gitlab,
  ExtensionProvider.jira,
  ExtensionProvider.slack,
] as const;
export const ExtensionState = {
  active: "active",
  draining: "draining",
  removed: "removed",
} as const;
export const ExtensionStates = [
  ExtensionState.active,
  ExtensionState.draining,
  ExtensionState.removed,
] as const;
export const ExtensionOperations = {
  install: "extensions.install",
  update: "extensions.update",
  remove: "extensions.remove",
  ingress: "extensions.ingress",
  read: "extensions.read",
  list: "extensions.list",
} as const;
export const ExtensionTools = {
  [ExtensionOperations.install]: "extensions_install",
  [ExtensionOperations.update]: "extensions_update",
  [ExtensionOperations.remove]: "extensions_remove",
  [ExtensionOperations.ingress]: "extensions_ingress",
  [ExtensionOperations.read]: "extensions_read",
  [ExtensionOperations.list]: "extensions_list",
} as const;
export const ExtensionLimits = {
  view: "extensions",
  coreApiVersion: 1,
  maxCapabilities: 16,
  maxOperations: 32,
  maxDependencies: 16,
  maxHops: 3,
  forbiddenCapabilities: [
    "core_verdict_write",
    "raw_db_owner",
    "host_docker_socket",
    "foreign_secret_read",
  ] as readonly string[],
} as const;
export const ExtensionSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_extension (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    namespace text NOT NULL, owner_id uuid NOT NULL,
    revision integer NOT NULL CHECK(revision>0), state text NOT NULL,
    record jsonb NOT NULL, PRIMARY KEY(workspace_id,id),
    UNIQUE(workspace_id,namespace));
    CREATE TABLE IF NOT EXISTS titan_extension_event (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), extension_id uuid NOT NULL,
      delivery_id text NOT NULL, digest text NOT NULL, receipt jsonb NOT NULL,
      PRIMARY KEY(workspace_id,extension_id,delivery_id));
    CREATE TABLE IF NOT EXISTS titan_extension_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  create: `INSERT INTO titan_extension(workspace_id,id,namespace,owner_id,revision,state,record)
    VALUES ($1,$2,$3,$4,1,$5,$6::jsonb)`,
  update: `UPDATE titan_extension SET revision=$3,state=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_extension WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  allActive: `SELECT record FROM titan_extension WHERE workspace_id=$1 AND state<>'removed' ORDER BY id`,
  list: `SELECT record FROM titan_extension WHERE workspace_id=$1
    AND ($2::uuid IS NULL OR id>$2) ORDER BY id LIMIT $3`,
  eventRead: `SELECT digest,receipt FROM titan_extension_event
    WHERE workspace_id=$1 AND extension_id=$2 AND delivery_id=$3`,
  eventSave: `INSERT INTO titan_extension_event(workspace_id,extension_id,delivery_id,digest,receipt)
    VALUES ($1,$2,$3,$4,$5::jsonb)`,
  replay: `SELECT digest,response FROM titan_extension_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_extension_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
