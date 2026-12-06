export const AdapterProvider = {
  github: "github",
  gitlab: "gitlab",
  jira: "jira",
  slack: "slack",
} as const;
export const AdapterProviders = [
  AdapterProvider.github,
  AdapterProvider.gitlab,
  AdapterProvider.jira,
  AdapterProvider.slack,
] as const;

export const AdapterDeliveryMode = {
  webhook: "webhook",
  socketMode: "socket_mode",
  hostedHttp: "hosted_http",
} as const;
export const AdapterDeliveryModes = [
  AdapterDeliveryMode.webhook,
  AdapterDeliveryMode.socketMode,
  AdapterDeliveryMode.hostedHttp,
] as const;

export const AdapterOperations = {
  register: "adapters.register",
  rotateToken: "adapters.rotate_token",
  webhookIngest: "adapters.webhook_ingest",
  dispatch: "adapters.dispatch",
  list: "adapters.list",
} as const;

export const AdapterTools = {
  [AdapterOperations.register]: "adapters_register",
  [AdapterOperations.rotateToken]: "adapters_rotate_token",
  [AdapterOperations.webhookIngest]: "adapters_webhook_ingest",
  [AdapterOperations.dispatch]: "adapters_dispatch",
  [AdapterOperations.list]: "adapters_list",
} as const;

export const AdapterLimits = {
  view: "adapters",
  href: "/dashboard?view=adapters",
  maxScopes: 32,
  maxEvents: 128,
  defaultTimeoutMs: 5000,
  hmacAlgorithm: "sha256",
  hex: "hex",
  post: "POST",
  contentTypeHeader: "content-type",
  contentTypeJson: "application/json",
  authHeader: "authorization",
  bearerPrefix: "Bearer ",
  actionHeader: "x-titan-adapter-action",
  providerHeader: "x-titan-adapter-provider",
  statusRateLimited: 429,
  statusConflict: 409,
  statusForbidden: 403,
  statusOkMin: 200,
  statusOkMax: 299,
} as const;

export const AdapterSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_adapter_connection (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
    id uuid NOT NULL,
    revision integer NOT NULL CHECK(revision>0),
    provider text NOT NULL,
    record jsonb NOT NULL,
    PRIMARY KEY(workspace_id, id));
    CREATE TABLE IF NOT EXISTS titan_adapter_event (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      connection_id uuid NOT NULL,
      delivery_id text NOT NULL,
      record jsonb NOT NULL,
      PRIMARY KEY(workspace_id, connection_id, delivery_id));
    CREATE TABLE IF NOT EXISTS titan_adapter_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      identity_id uuid NOT NULL,
      operation text NOT NULL,
      request_key text NOT NULL,
      digest text NOT NULL,
      response jsonb NOT NULL,
      PRIMARY KEY(workspace_id, identity_id, operation, request_key));`,
  connRead: `SELECT record FROM titan_adapter_connection WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  connUpsert: `INSERT INTO titan_adapter_connection(workspace_id,id,revision,provider,record)
    VALUES ($1,$2,$3,$4,$5::jsonb)
    ON CONFLICT (workspace_id,id) DO UPDATE SET revision=EXCLUDED.revision,provider=EXCLUDED.provider,record=EXCLUDED.record`,
  connList: `SELECT record FROM titan_adapter_connection WHERE workspace_id=$1 ORDER BY id LIMIT $2`,
  eventRead: `SELECT record FROM titan_adapter_event WHERE workspace_id=$1 AND connection_id=$2 AND delivery_id=$3 FOR UPDATE`,
  eventInsert: `INSERT INTO titan_adapter_event(workspace_id,connection_id,delivery_id,record)
    VALUES ($1,$2,$3,$4::jsonb) ON CONFLICT (workspace_id,connection_id,delivery_id) DO NOTHING`,
  eventList: `SELECT record FROM titan_adapter_event WHERE workspace_id=$1 ORDER BY delivery_id LIMIT $2`,
  replay: `SELECT digest,response FROM titan_adapter_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_adapter_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
