export const SpecState = {
  draft: "draft",
  approved: "approved",
  superseded: "superseded",
  archived: "archived",
} as const;
export const SpecStates = [
  SpecState.draft,
  SpecState.approved,
  SpecState.superseded,
  SpecState.archived,
] as const;
export const SpecTransitionAction = {
  approve: "approve",
  supersede: "supersede",
  archive: "archive",
} as const;
export const SpecTransitionActions = [
  SpecTransitionAction.approve,
  SpecTransitionAction.supersede,
  SpecTransitionAction.archive,
] as const;
export const BacklogState = {
  queued: "queued",
  running: "running",
  blocked: "blocked",
  done: "done",
} as const;
export const BacklogStates = [
  BacklogState.queued,
  BacklogState.running,
  BacklogState.blocked,
  BacklogState.done,
] as const;
export const IncidentState = {
  open: "open",
  uncertain: "uncertain",
  resolved: "resolved",
} as const;
export const IncidentStates = [
  IncidentState.open,
  IncidentState.uncertain,
  IncidentState.resolved,
] as const;
export const SpecOperations = {
  create: "specs.create",
  update: "specs.update",
  transition: "specs.transition",
  read: "specs.read",
  list: "specs.list",
  trace: "specs.trace",
  backlogCreate: "backlog.create",
  backlogPrioritize: "backlog.prioritize",
  backlogDispatch: "backlog.dispatch",
  backlogList: "backlog.list",
  releasePrepare: "releases.prepare",
  incidentRecord: "releases.incident",
} as const;
export const SpecTools = {
  [SpecOperations.create]: "specs_create",
  [SpecOperations.update]: "specs_update",
  [SpecOperations.transition]: "specs_transition",
  [SpecOperations.read]: "specs_read",
  [SpecOperations.list]: "specs_list",
  [SpecOperations.trace]: "specs_trace",
  [SpecOperations.backlogCreate]: "backlog_create",
  [SpecOperations.backlogPrioritize]: "backlog_prioritize",
  [SpecOperations.backlogDispatch]: "backlog_dispatch",
  [SpecOperations.backlogList]: "backlog_list",
  [SpecOperations.releasePrepare]: "releases_prepare",
  [SpecOperations.incidentRecord]: "releases_incident",
} as const;
export const SpecLimits = {
  criteria: 32,
  dependencies: 32,
  audit: 64,
  rank: 10000,
  recoveryRank: 1,
  view: "specs",
  href: "/dashboard?view=specs",
  idQuery: "&id=",
} as const;
export const SpecSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_spec (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    state text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_spec_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));
    CREATE TABLE IF NOT EXISTS titan_backlog (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
      rank integer NOT NULL, state text NOT NULL, record jsonb NOT NULL,
      PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_release (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      spec_id uuid NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_incident (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
      spec_id uuid NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));`,
  create: `INSERT INTO titan_spec(workspace_id,id,owner_id,revision,state,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  update: `UPDATE titan_spec SET revision=$3,state=$4,record=$5::jsonb WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_spec WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  list: `SELECT record FROM titan_spec WHERE workspace_id=$1
    AND ($2::uuid IS NULL OR id>$2) ORDER BY id LIMIT $3`,
  backlogCreate: `INSERT INTO titan_backlog(workspace_id,id,owner_id,revision,rank,state,record)
    VALUES ($1,$2,$3,1,$4,$5,$6::jsonb)`,
  backlogUpdate: `UPDATE titan_backlog SET revision=$3,rank=$4,state=$5,record=$6::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  backlogRead: `SELECT record FROM titan_backlog WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  backlogList: `SELECT record FROM titan_backlog WHERE workspace_id=$1
    AND ($2::uuid IS NULL OR record->>'specId'=$2::text) ORDER BY rank ASC, id ASC LIMIT $3`,
  releaseCreate: `INSERT INTO titan_release(workspace_id,id,spec_id,record) VALUES ($1,$2,$3,$4::jsonb)`,
  releaseBySpec: `SELECT record FROM titan_release WHERE workspace_id=$1 AND spec_id=$2 ORDER BY id LIMIT $3`,
  incidentCreate: `INSERT INTO titan_incident(workspace_id,id,spec_id,record) VALUES ($1,$2,$3,$4::jsonb)`,
  incidentBySpec: `SELECT record FROM titan_incident WHERE workspace_id=$1 AND spec_id=$2 ORDER BY id LIMIT $3`,
  replay: `SELECT digest,response FROM titan_spec_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_spec_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
