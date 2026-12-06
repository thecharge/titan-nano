export const UpgradePhase = {
  idle: "idle",
  draining: "draining",
  backedUp: "backed_up",
  migrated: "migrated",
  verified: "verified",
  rolledBack: "rolled_back",
  failed: "failed",
} as const;
export const UpgradePhases = [
  UpgradePhase.idle,
  UpgradePhase.draining,
  UpgradePhase.backedUp,
  UpgradePhase.migrated,
  UpgradePhase.verified,
  UpgradePhase.rolledBack,
  UpgradePhase.failed,
] as const;
export const FeedStatus = {
  fresh: "fresh",
  stale: "stale",
  failed: "failed",
} as const;
export const FeedStatuses = [FeedStatus.fresh, FeedStatus.stale, FeedStatus.failed] as const;
export const UpgradeOperations = {
  check: "upgrades.check",
  policy: "upgrades.policy",
  run: "upgrades.run",
  read: "upgrades.read",
} as const;
export const UpgradeTools = {
  [UpgradeOperations.check]: "upgrades_check",
  [UpgradeOperations.policy]: "upgrades_policy",
  [UpgradeOperations.run]: "upgrades_run",
  [UpgradeOperations.read]: "upgrades_read",
} as const;
export const UpgradeLimits = {
  view: "upgrades",
  currentSchemaVersion: 24,
  supportedArch: ["x64", "arm64"] as readonly string[],
  maxJournal: 64,
} as const;
export const UpgradeSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_upgrade_state (
    workspace_id uuid PRIMARY KEY REFERENCES titan_workspace(id),
    revision integer NOT NULL CHECK(revision>0),
    record jsonb NOT NULL);
    CREATE TABLE IF NOT EXISTS titan_upgrade_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  read: `SELECT record FROM titan_upgrade_state WHERE workspace_id=$1 FOR UPDATE`,
  upsert: `INSERT INTO titan_upgrade_state(workspace_id,revision,record)
    VALUES ($1,$2,$3::jsonb)
    ON CONFLICT (workspace_id) DO UPDATE SET revision=EXCLUDED.revision,record=EXCLUDED.record`,
  replay: `SELECT digest,response FROM titan_upgrade_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_upgrade_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
