export const ArtifactRootSettings = { maximumRoots: 256, requestKeyLength: 128 } as const;
export const ArtifactDashboard = {
  view: "artifacts",
  href: "/dashboard?view=artifacts",
  root: "&rootId=",
  selected: "&id=",
  rootsAfter: "&rootAfter=",
  after: "&after=",
} as const;
export const ArtifactOperations = {
  registerRoot: "artifacts.roots.register",
  root: "artifacts.roots.read",
  roots: "artifacts.roots.list",
  read: "artifacts.read",
  list: "artifacts.list",
  revision: "artifacts.revisions.read",
} as const;
export const ArtifactTools = {
  [ArtifactOperations.registerRoot]: "artifacts_roots_register",
  [ArtifactOperations.root]: "artifacts_roots_read",
  [ArtifactOperations.roots]: "artifacts_roots_list",
  [ArtifactOperations.read]: "artifacts_read",
  [ArtifactOperations.list]: "artifacts_list",
  [ArtifactOperations.revision]: "artifacts_revisions_read",
} as const;
export const ArtifactRootSql = {
  schema: `CREATE TABLE titan_artifact_root_request (
    workspace_id uuid NOT NULL,actor_id uuid NOT NULL,request_key text NOT NULL,digest text NOT NULL,
    root_id uuid NOT NULL,record jsonb NOT NULL,
    PRIMARY KEY(workspace_id,actor_id,request_key),
    FOREIGN KEY(workspace_id,actor_id) REFERENCES titan_membership(workspace_id,identity_id),
    FOREIGN KEY(workspace_id,root_id) REFERENCES titan_artifact_root(workspace_id,id));`,
  lock: "SELECT pg_advisory_xact_lock(hashtextextended('titan-artifact-roots-v2',0))",
  scope: `SELECT EXISTS (SELECT 1 FROM titan_membership m WHERE m.workspace_id=$1 AND m.identity_id=$2 AND m.active=true)
    AND CASE WHEN $5='user' THEN $3::uuid IS NULL
      WHEN $5='project' THEN titan_project_open($1,$3,$4) AND titan_project_role($1,$3,$4)='owner'
        AND titan_project_role($1,$3,$2) IS NOT NULL ELSE false END AS allowed`,
  previous: `SELECT digest,record FROM titan_artifact_root_request
    WHERE workspace_id=$1 AND actor_id=$2 AND request_key=$3`,
  registered: `SELECT jsonb_build_object('workspaceId',workspace_id,'id',id,'scope',scope,'ownerId',owner_id,
    'projectId',project_id,'active',active,'location',location,'device',device,'inode',inode) AS record
    FROM titan_artifact_root ORDER BY workspace_id,id LIMIT $1`,
  save: `INSERT INTO titan_artifact_root(workspace_id,id,scope,scope_id,owner_id,project_id,location,device,inode,active)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,true)`,
  remember: `INSERT INTO titan_artifact_root_request(workspace_id,actor_id,request_key,digest,root_id,record)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
} as const;
