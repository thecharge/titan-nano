export const GateMode = {
  advisory: "advisory",
  automatic: "automatic",
} as const;
export const GateModes = [GateMode.advisory, GateMode.automatic] as const;
export const PredictionLabel = {
  accept: "accept",
  reject: "reject",
  abstain: "abstain",
} as const;
export const PredictionLabels = [
  PredictionLabel.accept,
  PredictionLabel.reject,
  PredictionLabel.abstain,
] as const;
export const CalibrationOperations = {
  datasetSave: "calibration.dataset",
  evaluate: "calibration.evaluate",
  policyUpdate: "calibration.policy",
  read: "calibration.read",
  list: "calibration.list",
} as const;
export const CalibrationTools = {
  [CalibrationOperations.datasetSave]: "calibration_dataset",
  [CalibrationOperations.evaluate]: "calibration_evaluate",
  [CalibrationOperations.policyUpdate]: "calibration_policy",
  [CalibrationOperations.read]: "calibration_read",
  [CalibrationOperations.list]: "calibration_list",
} as const;
export const CalibrationLimits = {
  cases: 128,
  reports: 64,
  adjudications: 64,
  view: "calibration",
} as const;
export const CalibrationSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_calibration (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    owner_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    domain text NOT NULL, record jsonb NOT NULL, PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_calibration_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  create: `INSERT INTO titan_calibration(workspace_id,id,owner_id,revision,domain,record)
    VALUES ($1,$2,$3,1,$4,$5::jsonb)`,
  update: `UPDATE titan_calibration SET revision=$3,record=$4::jsonb WHERE workspace_id=$1 AND id=$2`,
  read: `SELECT record FROM titan_calibration WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  list: `SELECT record FROM titan_calibration WHERE workspace_id=$1
    AND ($2::uuid IS NULL OR id>$2) ORDER BY id LIMIT $3`,
  replay: `SELECT digest,response FROM titan_calibration_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_calibration_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
