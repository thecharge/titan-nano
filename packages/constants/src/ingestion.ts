export const IngestionState = {
  unassessed: "unassessed",
  quarantined: "quarantined",
  trusted: "trusted",
  stale: "stale",
} as const;
export const IngestionStates = [
  IngestionState.unassessed,
  IngestionState.quarantined,
  IngestionState.trusted,
  IngestionState.stale,
] as const;
export const FormalOutcome = {
  passed: "passed",
  inconsistent: "inconsistent",
  unsupported: "unsupported",
  timeout: "timeout",
} as const;
export const FormalOutcomes = [
  FormalOutcome.passed,
  FormalOutcome.inconsistent,
  FormalOutcome.unsupported,
  FormalOutcome.timeout,
] as const;
export const MutantOutcome = {
  killed: "killed",
  survived: "survived",
  equivalent: "equivalent",
  excluded: "excluded",
  unresolved: "unresolved",
} as const;
export const MutantOutcomes = [
  MutantOutcome.killed,
  MutantOutcome.survived,
  MutantOutcome.equivalent,
  MutantOutcome.excluded,
  MutantOutcome.unresolved,
] as const;
export const IngestionOperations = {
  submit: "ingestion.submit",
  evaluate: "ingestion.evaluate",
  corroborate: "ingestion.corroborate",
  publish: "ingestion.publish",
  retract: "ingestion.retract",
  read: "ingestion.read",
  list: "ingestion.list",
} as const;
export const IngestionTools = {
  [IngestionOperations.submit]: "ingestion_submit",
  [IngestionOperations.evaluate]: "ingestion_evaluate",
  [IngestionOperations.corroborate]: "ingestion_corroborate",
  [IngestionOperations.publish]: "ingestion_publish",
  [IngestionOperations.retract]: "ingestion_retract",
  [IngestionOperations.read]: "ingestion_read",
  [IngestionOperations.list]: "ingestion_list",
} as const;
export const IngestionLimits = {
  sources: 64,
  mutants: 64,
  predictions: 64,
  reviews: 32,
  view: "ingestion",
  href: "/dashboard?view=ingestion",
  idQuery: "&id=",
  quantifierPattern: /\b(for\s+all|exists)\b/i,
  negatedModalPattern: /\bmust\s+not\b/i,
  doubleNegationPattern: /\bnot\s+not\b/i,
  identifierPattern: /\b[A-Z]{2,5}-\d+\b|#[0-9]+\b/,
  contradictionUpper: /\b([a-z][a-z0-9_]*)\s*<=?\s*(-?\d+)\b/i,
  contradictionLower: /\b([a-z][a-z0-9_]*)\s*>=?\s*(-?\d+)\b/i,
  boundaryPattern: /\b(?:days\s*<=|under|within)\s*(\d+)\b/i,
  deadlinePattern: /\b(?:within\s+(\d+)\s+days?|(?:by|before)\s+(\d{4}-\d{2}-\d{2}))\b/i,
} as const;
export const IngestionSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_ingestion (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    state text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_ingestion_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));
    CREATE INDEX IF NOT EXISTS titan_ingestion_state ON titan_ingestion(workspace_id,state,id);`,
  create: `INSERT INTO titan_ingestion(workspace_id,id,owner_id,revision,state,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  update: `UPDATE titan_ingestion SET revision=$3,state=$4,record=$5::jsonb
    WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_ingestion WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  list: `SELECT record FROM titan_ingestion WHERE workspace_id=$1
    AND ($2::boolean = false OR state='trusted')
    AND ($3::uuid IS NULL OR id>$3) ORDER BY id LIMIT $4`,
  bySource: `SELECT record FROM titan_ingestion WHERE workspace_id=$1
    AND EXISTS (SELECT 1 FROM jsonb_array_elements(record->'sources') AS src WHERE src->>'id'=$2::text)
    FOR UPDATE`,
  replay: `SELECT digest,response FROM titan_ingestion_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_ingestion_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
