export const FederationMode = {
  local: "local",
  hosted: "hosted",
} as const;
export const FederationModes = [FederationMode.local, FederationMode.hosted] as const;
export const FederationLinkState = {
  connected: "connected",
  revoked: "revoked",
  departed: "departed",
} as const;
export const FederationLinkStates = [
  FederationLinkState.connected,
  FederationLinkState.revoked,
  FederationLinkState.departed,
] as const;
export const GraphVisibility = {
  shared: "shared",
  private: "private",
} as const;
export const GraphVisibilities = [GraphVisibility.shared, GraphVisibility.private] as const;
export const FederationOperations = {
  join: "federation.join",
  succeed: "federation.succeed",
  linkState: "federation.link_state",
  sync: "federation.sync",
  retract: "federation.retract",
  list: "federation.list",
  replicate: "federation.replicate",
} as const;
export const FederationTools = {
  [FederationOperations.join]: "federation_join",
  [FederationOperations.succeed]: "federation_succeed",
  [FederationOperations.linkState]: "federation_link_state",
  [FederationOperations.sync]: "federation_sync",
  [FederationOperations.retract]: "federation_retract",
  [FederationOperations.list]: "federation_list",
  [FederationOperations.replicate]: "federation_replicate",
} as const;
export const FederationLimits = {
  view: "federation",
  protocolVersion: 1,
  maxDependencies: 32,
} as const;
export const FederationTransportSettings = {
  timeoutMs: 10000,
  traceparentHeader: "traceparent",
  apiPrefix: "/api/",
  originHeader: "origin",
  contentTypeHeader: "content-type",
  jsonMime: "application/json",
  postMethod: "POST",
  replicatePrefix: "fed-rep-",
  separator: ":",
  defaultTraceparent: "00-11111111111111111111111111111111-2222222222222222-01",
} as const;
export const FederationSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_federation_node (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    org_id text NOT NULL, owner_id uuid NOT NULL,
    revision integer NOT NULL CHECK(revision>0), link_state text NOT NULL,
    coordinator_term integer NOT NULL CHECK(coordinator_term>0),
    record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_federation_graph (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      origin_node_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
      retracted boolean NOT NULL DEFAULT false, record jsonb NOT NULL,
      PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_federation_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  nodeCreate: `INSERT INTO titan_federation_node(workspace_id,id,org_id,owner_id,revision,link_state,coordinator_term,record)
    VALUES ($1,$2,$3,$4,1,$5,$6,$7::jsonb)`,
  nodeUpdate: `UPDATE titan_federation_node SET revision=$3,link_state=$4,coordinator_term=$5,record=$6::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  nodeRead: `SELECT record FROM titan_federation_node WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  nodeList: `SELECT record FROM titan_federation_node WHERE workspace_id=$1 ORDER BY id LIMIT $2`,
  graphCreate: `INSERT INTO titan_federation_graph(workspace_id,id,origin_node_id,revision,retracted,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  graphUpdate: `UPDATE titan_federation_graph SET revision=$3,retracted=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  graphRead: `SELECT record FROM titan_federation_graph WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  graphList: `SELECT record FROM titan_federation_graph WHERE workspace_id=$1 ORDER BY id LIMIT $2`,
  replay: `SELECT digest,response FROM titan_federation_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_federation_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
