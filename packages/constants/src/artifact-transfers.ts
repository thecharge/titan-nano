export const ArtifactTransferOperations = {
  uploadStart: "artifacts.upload_start",
  uploadComplete: "artifacts.upload_complete",
  uploadCancel: "artifacts.upload_cancel",
  downloadRange: "artifacts.download_range",
  updateMetadata: "artifacts.update_metadata",
  remove: "artifacts.delete",
  recover: "artifacts.recover",
  s3Check: "artifacts.s3_check",
} as const;
export const ArtifactTransferTools = {
  [ArtifactTransferOperations.uploadStart]: "artifacts_upload_start",
  [ArtifactTransferOperations.uploadComplete]: "artifacts_upload_complete",
  [ArtifactTransferOperations.uploadCancel]: "artifacts_upload_cancel",
  [ArtifactTransferOperations.downloadRange]: "artifacts_download_range",
  [ArtifactTransferOperations.updateMetadata]: "artifacts_update_metadata",
  [ArtifactTransferOperations.remove]: "artifacts_delete",
  [ArtifactTransferOperations.recover]: "artifacts_recover",
  [ArtifactTransferOperations.s3Check]: "artifacts_s3_check",
} as const;
export const S3Provider = {
  minio: "minio",
  rustFs: "rust-fs",
  s3: "s3",
} as const;
export const S3Providers = [S3Provider.minio, S3Provider.rustFs, S3Provider.s3] as const;
export const ArtifactTransferLimits = {
  namespace: "artifact-transfer",
  maxInlineBytes: 1048576,
  defaultQuotaBytes: 10485760,
  base64: "base64",
  utf8: "utf8",
  uploadPending: "pending",
  uploadCompleted: "completed",
  uploadCancelled: "cancelled",
  uploadFailed: "failed",
  http: "http:",
  https: "https:",
  slash: "/",
  probePrefix: ".titan-probe-",
  probePayload: "titan-s3-probe-ok",
  probeRange: "bytes=0-4",
  probeSlice: "titan",
  putMethod: "PUT",
  headMethod: "HEAD",
  deleteMethod: "DELETE",
  checksumHeader: "x-amz-checksum-sha256",
  etagHeader: "etag",
  rangeHeader: "range",
  partialStatus: 206,
  maxBackupEntries: 128,
} as const;
export const ArtifactTransferSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_artifact_upload (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id), id uuid NOT NULL,
    artifact_id uuid NOT NULL, revision integer NOT NULL CHECK(revision>0),
    root_id uuid NOT NULL, object_key uuid NOT NULL, owner_id uuid NOT NULL,
    expected_bytes bigint NOT NULL CHECK(expected_bytes>=0),
    expected_checksum text NOT NULL CHECK(expected_checksum ~ '^[a-f0-9]{64}$'),
    quota_bytes bigint NOT NULL CHECK(quota_bytes>=0),
    state text NOT NULL CHECK(state IN ('pending','completed','cancelled','failed')),
    PRIMARY KEY(workspace_id,id));
    CREATE TABLE IF NOT EXISTS titan_artifact_transfer_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
      operation text NOT NULL, request_key text NOT NULL, digest text NOT NULL, response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));`,
  rootLocation: `SELECT id,scope,scope_id AS "scopeId",owner_id AS "ownerId",project_id AS "projectId",location,active
    FROM titan_artifact_root WHERE workspace_id=$1 AND id=$4 AND titan_artifact_scope($1,scope,scope_id,$2::uuid,$3::uuid)`,
  insertArtifact: `INSERT INTO titan_artifact(workspace_id,id,scope,scope_id,owner_id,project_id,name,media_type,tags,metadata,state,current_revision)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,'pending',NULL)`,
  insertRevision: `INSERT INTO titan_artifact_revision(workspace_id,artifact_id,revision,root_id,scope,scope_id,object_key,bytes,checksum,media_type,state)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending')`,
  insertUpload: `INSERT INTO titan_artifact_upload(workspace_id,id,artifact_id,revision,root_id,object_key,owner_id,expected_bytes,expected_checksum,quota_bytes,state)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'pending')`,
  readUpload: `SELECT id,artifact_id AS "artifactId",revision,root_id AS "rootId",object_key AS "objectKey",
    owner_id AS "ownerId",expected_bytes AS "expectedBytes",expected_checksum AS "expectedChecksum",
    quota_bytes AS "quotaBytes",state
    FROM titan_artifact_upload WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  completeUpload: `UPDATE titan_artifact_upload SET state=$3 WHERE workspace_id=$1 AND id=$2`,
  markRevision: `UPDATE titan_artifact_revision SET state=$4,bytes=$5,checksum=$6
    WHERE workspace_id=$1 AND artifact_id=$2 AND revision=$3`,
  markArtifactReady: `UPDATE titan_artifact SET state='ready',current_revision=$3
    WHERE workspace_id=$1 AND id=$2`,
  markArtifactState: `UPDATE titan_artifact SET state=$3 WHERE workspace_id=$1 AND id=$2`,
  readRevisionObject: `SELECT v.root_id AS "rootId",v.object_key AS "objectKey",v.checksum,v.bytes,r.location
    FROM titan_artifact_revision v
    JOIN titan_artifact a ON a.workspace_id=v.workspace_id AND a.id=v.artifact_id
    JOIN titan_artifact_root r ON r.workspace_id=v.workspace_id AND r.id=v.root_id
    WHERE v.workspace_id=$1 AND v.artifact_id=$4 AND v.revision=$5 AND v.state='ready'
      AND a.state NOT IN ('deleting','deleted') AND titan_artifact_scope($1,a.scope,a.scope_id,$2::uuid,$3::uuid)`,
  updateMetadata: `UPDATE titan_artifact SET name=$5,tags=$6::jsonb,metadata=$7::jsonb
    WHERE workspace_id=$1 AND id=$4 AND state='ready' AND titan_artifact_scope($1,scope,scope_id,$2::uuid,$3::uuid)
    RETURNING id`,
  softDelete: `UPDATE titan_artifact SET state='deleted'
    WHERE workspace_id=$1 AND id=$4 AND state<>'deleted' AND titan_artifact_scope($1,scope,scope_id,$2::uuid,$3::uuid)
    RETURNING id`,
  pendingUploads: `SELECT id,artifact_id AS "artifactId",revision FROM titan_artifact_upload
    WHERE workspace_id=$1 AND owner_id=$2 AND state='pending' FOR UPDATE`,
  deletingArtifacts: `SELECT id FROM titan_artifact
    WHERE workspace_id=$1 AND state='deleting' AND titan_artifact_scope($1,scope,scope_id,$2::uuid,$3::uuid) FOR UPDATE`,
  replay: `SELECT digest,response FROM titan_artifact_transfer_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  saveRequest: `INSERT INTO titan_artifact_transfer_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
