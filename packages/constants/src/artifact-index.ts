import { ArtifactStorageSettings } from "./artifacts.ts";

export enum ArtifactState {
  Pending = "pending",
  Ready = "ready",
  Failed = "failed",
  Deleting = "deleting",
  Deleted = "deleted",
}

export const ArtifactIndexSettings = {
  nameLength: 255,
  mediaTypeLength: 255,
  tagCount: 32,
  tagLength: 80,
  metadataBytes: 16384,
  page: 100,
} as const;

const scopeColumns = `scope text NOT NULL CHECK(scope IN ('user','project')),scope_id uuid NOT NULL,
  owner_id uuid NOT NULL,project_id uuid,
  CHECK((scope='user' AND scope_id=owner_id AND project_id IS NULL)
    OR (scope='project' AND project_id IS NOT NULL AND scope_id=project_id)),
  FOREIGN KEY(workspace_id,owner_id) REFERENCES titan_membership(workspace_id,identity_id),
  FOREIGN KEY(workspace_id,project_id) REFERENCES titan_project(workspace_id,id)`;
const rootRecord = `jsonb_build_object('workspaceId',r.workspace_id,'id',r.id,'scope',r.scope,
  'ownerId',r.owner_id,'projectId',r.project_id,'active',r.active)`;
const artifactRecord = `jsonb_build_object('workspaceId',a.workspace_id,'id',a.id,'scope',a.scope,
  'ownerId',a.owner_id,'projectId',a.project_id,'name',a.name,'mediaType',a.media_type,
  'tags',a.tags,'metadata',a.metadata,'state',a.state,'revision',a.current_revision)`;
const revisionRecord = `jsonb_build_object('workspaceId',v.workspace_id,'id',v.artifact_id,
  'revision',v.revision,'rootId',v.root_id,'bytes',v.bytes,'checksum',v.checksum,
  'mediaType',v.media_type,'state',v.state)`;
const scopeRead = `titan_artifact_scope($1,scope,scope_id,$2::uuid,$3::uuid)`;

export const ArtifactIndexSql = {
  schema: `CREATE TABLE titan_artifact_root (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),id uuid NOT NULL,
    ${scopeColumns},location text NOT NULL CHECK(length(location)>0 AND length(location)<=${ArtifactStorageSettings.maximumRootLength}),
    device text NOT NULL CHECK(device ~ '^[0-9]{1,20}$'),inode text NOT NULL CHECK(inode ~ '^[0-9]{1,20}$'),
    active boolean NOT NULL DEFAULT false,
    PRIMARY KEY(workspace_id,id),UNIQUE(device,inode),UNIQUE(workspace_id,id,scope,scope_id));
  CREATE TABLE titan_artifact (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),id uuid NOT NULL,
    ${scopeColumns},name text NOT NULL CHECK(length(name)>0 AND length(name)<=${ArtifactIndexSettings.nameLength}),
    media_type text NOT NULL CHECK(length(media_type)>0 AND length(media_type)<=${ArtifactIndexSettings.mediaTypeLength}),
    tags jsonb NOT NULL DEFAULT '[]'::jsonb CHECK(jsonb_typeof(tags)='array' AND jsonb_array_length(tags)<=${ArtifactIndexSettings.tagCount}),
    metadata jsonb NOT NULL DEFAULT '{}'::jsonb CHECK(jsonb_typeof(metadata)='object' AND octet_length(metadata::text)<=${ArtifactIndexSettings.metadataBytes}),
    state text NOT NULL CHECK(state IN ('pending','ready','failed','deleting','deleted')),
    current_revision integer CHECK(current_revision>0),
    ready_revision_state text GENERATED ALWAYS AS (CASE WHEN state='ready' THEN 'ready' ELSE NULL END) STORED,
    CHECK(state<>'ready' OR current_revision IS NOT NULL),
    PRIMARY KEY(workspace_id,id),UNIQUE(workspace_id,id,scope,scope_id));
  CREATE TABLE titan_artifact_revision (
    workspace_id uuid NOT NULL,artifact_id uuid NOT NULL,revision integer NOT NULL CHECK(revision>0),
    root_id uuid NOT NULL,scope text NOT NULL,scope_id uuid NOT NULL,object_key uuid NOT NULL,
    bytes bigint NOT NULL CHECK(bytes>=0 AND bytes<=${ArtifactStorageSettings.maximumBytes}),
    checksum text NOT NULL CHECK(checksum ~ '^[a-f0-9]{64}$'),
    media_type text NOT NULL CHECK(length(media_type)>0 AND length(media_type)<=${ArtifactIndexSettings.mediaTypeLength}),
    state text NOT NULL CHECK(state IN ('pending','ready','failed','deleting','deleted')),
    PRIMARY KEY(workspace_id,artifact_id,revision),UNIQUE(workspace_id,artifact_id,revision,state),
    UNIQUE(workspace_id,root_id,object_key),
    FOREIGN KEY(workspace_id,artifact_id,scope,scope_id) REFERENCES titan_artifact(workspace_id,id,scope,scope_id),
    FOREIGN KEY(workspace_id,root_id,scope,scope_id) REFERENCES titan_artifact_root(workspace_id,id,scope,scope_id));
  ALTER TABLE titan_artifact ADD CONSTRAINT titan_artifact_current_revision
    FOREIGN KEY(workspace_id,id,current_revision) REFERENCES titan_artifact_revision(workspace_id,artifact_id,revision)
    DEFERRABLE INITIALLY DEFERRED;
  ALTER TABLE titan_artifact ADD CONSTRAINT titan_artifact_ready_revision
    FOREIGN KEY(workspace_id,id,current_revision,ready_revision_state)
    REFERENCES titan_artifact_revision(workspace_id,artifact_id,revision,state) DEFERRABLE INITIALLY DEFERRED;
  CREATE INDEX titan_artifact_scope_page ON titan_artifact(workspace_id,scope,scope_id,id);
  CREATE INDEX titan_artifact_root_scope_page ON titan_artifact_root(workspace_id,scope,scope_id,id);
  CREATE INDEX titan_artifact_revision_root ON titan_artifact_revision(workspace_id,root_id);
  CREATE FUNCTION titan_artifact_scope(space uuid,kind text,scope_id uuid,actor uuid,connection uuid)
  RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM titan_membership m WHERE m.workspace_id=space AND m.identity_id=actor AND m.active=true)
      AND CASE WHEN kind='user' THEN scope_id=actor AND titan_selected_project(space,actor,connection) IS NULL
        WHEN kind='project' THEN scope_id=titan_selected_project(space,actor,connection) AND titan_project_open(space,scope_id,actor)
        ELSE false END
  $$;`,
  root: `SELECT ${rootRecord} AS record FROM titan_artifact_root r
    WHERE workspace_id=$1 AND id=$4 AND ${scopeRead}`,
  roots: `SELECT ${rootRecord} AS record FROM titan_artifact_root r
    WHERE workspace_id=$1 AND ${scopeRead} AND ($4::uuid IS NULL OR id>$4)
      AND ($5::boolean IS NULL OR active=$5) ORDER BY id LIMIT $6`,
  read: `SELECT ${artifactRecord} AS record FROM titan_artifact a
    WHERE workspace_id=$1 AND id=$4 AND ${scopeRead}`,
  list: `SELECT ${artifactRecord} AS record FROM titan_artifact a
    WHERE workspace_id=$1 AND ${scopeRead} AND ($4::uuid IS NULL OR id>$4)
      AND ($5::text IS NULL OR state=$5) AND strpos(lower(name),lower($6))>0
      AND ($7::text IS NULL OR media_type=$7) ORDER BY id LIMIT $8`,
  revision: `SELECT ${revisionRecord} AS record FROM titan_artifact_revision v
    JOIN titan_artifact a ON a.workspace_id=v.workspace_id AND a.id=v.artifact_id
    WHERE v.workspace_id=$1 AND v.artifact_id=$4 AND v.revision=$5 AND v.state='ready'
      AND a.state NOT IN ('deleting','deleted') AND titan_artifact_scope($1,a.scope,a.scope_id,$2::uuid,$3::uuid)`,
} as const;
