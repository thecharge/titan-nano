export const VerificationProperty = {
  schemaValid: "schema_valid",
  dependenciesResolved: "dependencies_resolved",
  personaEvaluated: "persona_evaluated",
  workflowAcyclic: "workflow_acyclic",
  formalGuardProved: "formal_guard_proved",
  releaseGate: "release_gate",
} as const;
export const VerificationProperties = [
  VerificationProperty.schemaValid,
  VerificationProperty.dependenciesResolved,
  VerificationProperty.personaEvaluated,
  VerificationProperty.workflowAcyclic,
  VerificationProperty.formalGuardProved,
  VerificationProperty.releaseGate,
] as const;

export const VerificationStatus = {
  passed: "passed",
  failed: "failed",
  unresolved: "unresolved",
} as const;
export const VerificationStatuses = [
  VerificationStatus.passed,
  VerificationStatus.failed,
  VerificationStatus.unresolved,
] as const;

export const VerificationOperations = {
  dryRun: "verification.dry_run",
  verify: "verification.verify",
  publish: "verification.publish",
  exportItem: "verification.export",
  skillGuide: "verification.skill_guide",
} as const;

export const VerificationTools = {
  [VerificationOperations.dryRun]: "verification_dry_run",
  [VerificationOperations.verify]: "verification_verify",
  [VerificationOperations.publish]: "verification_publish",
  [VerificationOperations.exportItem]: "verification_export",
  [VerificationOperations.skillGuide]: "verification_skill_guide",
} as const;

export const VerificationLimits = {
  view: "verification",
  maxExportBytes: 262144,
  maxRequiredProperties: 8,
  maxDependencies: 32,
  baseBudgetCost: 10,
  stepBudgetCost: 5,
  authoritativeSource: "operation_registry",
  readPermission: "catalog:read",
  runPermission: "runs:start",
  redacted: "[REDACTED]",
  unsafePathPattern:
    /(?:^|[\s/\\])\.\.(?:$|[\s/\\])|[;&|`$()]|^\/(?:etc|proc|sys|var|tmp|root|home)\b/i,
  secretKeyPattern: /secret|token|password|api_?key|credential|authorization|cookie/i,
  guideHeading: "# Titan Operation Skill Guide\n\n",
  guideLinePrefix: "- `",
  guideToolSeparator: "` (`",
  guideRoleSeparator: "`) [",
  guideDescSeparator: "]: ",
  commaSpace: ", ",
  newline: "\n",
  objectType: "object",
} as const;

export const TelemetryContextLimits = {
  traceparentHeader: "traceparent",
  baggageHeader: "baggage",
  traceparentPattern: /^00-([0-9a-f]{32})-([0-9a-f]{16})-[0-9a-f]{2}$/,
  sensitiveKeyPattern:
    /(?:^|_|-)(?:auth|authorization|cookie|secret|token|password|key|role|grant|admin|owner|privilege|bearer)(?:$|_|-)/i,
  maxBaggagePairs: 8,
  maxBaggageValueLength: 64,
  baggageSeparator: ",",
  equals: "=",
  correlationKey: "correlation",
} as const;

export const VerificationSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_verification_report (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
    item_id uuid NOT NULL,
    revision integer NOT NULL CHECK(revision>0),
    property text NOT NULL,
    status text NOT NULL,
    record jsonb NOT NULL,
    PRIMARY KEY(workspace_id, item_id, revision, property));
    CREATE TABLE IF NOT EXISTS titan_verification_publication (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      item_id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0),
      record jsonb NOT NULL,
      PRIMARY KEY(workspace_id, item_id, revision));
    CREATE TABLE IF NOT EXISTS titan_verification_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
      identity_id uuid NOT NULL,
      operation text NOT NULL,
      request_key text NOT NULL,
      digest text NOT NULL,
      response jsonb NOT NULL,
      PRIMARY KEY(workspace_id, identity_id, operation, request_key));`,
  reportUpsert: `INSERT INTO titan_verification_report(workspace_id,item_id,revision,property,status,record)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)
    ON CONFLICT (workspace_id,item_id,revision,property)
    DO UPDATE SET status=EXCLUDED.status,record=EXCLUDED.record`,
  reportsByRevision: `SELECT record FROM titan_verification_report
    WHERE workspace_id=$1 AND item_id=$2 AND revision=$3 ORDER BY property`,
  publicationUpsert: `INSERT INTO titan_verification_publication(workspace_id,item_id,revision,record)
    VALUES ($1,$2,$3,$4::jsonb)
    ON CONFLICT (workspace_id,item_id,revision)
    DO UPDATE SET record=EXCLUDED.record`,
  replay: `SELECT digest,response FROM titan_verification_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_verification_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
