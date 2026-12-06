export const ProjectOperations = {
  create: "projects.create",
  update: "projects.update",
  read: "projects.read",
  list: "projects.list",
  history: "projects.history",
  people: "projects.people",
  events: "projects.events",
  selection: "projects.selection",
  select: "projects.select",
  contexts: "projects.contexts",
  contextHistory: "projects.contextHistory",
  release: "projects.release",
} as const;

export const ProjectTools = {
  [ProjectOperations.create]: "projects_create",
  [ProjectOperations.update]: "projects_update",
  [ProjectOperations.read]: "projects_read",
  [ProjectOperations.list]: "projects_list",
  [ProjectOperations.history]: "projects_history",
  [ProjectOperations.people]: "projects_people",
  [ProjectOperations.events]: "projects_events",
  [ProjectOperations.selection]: "projects_selection",
  [ProjectOperations.select]: "projects_select",
  [ProjectOperations.contexts]: "projects_contexts",
  [ProjectOperations.contextHistory]: "projects_context_history",
  [ProjectOperations.release]: "projects_release",
} as const;

export const ProjectSettings = {
  nameLength: 160,
  descriptionLength: 4000,
  members: 64,
  history: 100,
  contexts: 128,
  defaultContext: "00000000-0000-4000-8000-000000000001",
  contextHeader: "x-titan-context",
  contextQuery: "titan_context",
  contextCookie: "titan_context",
  cookieAttributes: "; Path=/; HttpOnly; SameSite=Strict",
  secureCookie: "; Secure",
  view: "projects",
  href: "/dashboard?view=projects",
  selected: "&id=",
  next: "&after=",
  topic: "projects",
  booleanValues: ["true", "false"],
  memberIds: "memberIds",
  memberRoles: "memberRoles",
  removed: "remove",
  activeQuery: "projectActive",
  activeField: "active",
  contextField: "contextId",
  contextPage: 10,
  contextAfter: "contextAfter",
  contextBefore: "contextBefore",
  memberPage: 10,
  memberSearch: "memberSearch",
} as const;

export const ProjectDashboardStyle = `.project-controls{max-width:70rem}.project-controls .project-form{display:grid;gap:16px}.project-controls textarea{min-height:6rem;font:inherit}.project-controls fieldset{display:grid;gap:12px;border:1px solid var(--border);border-radius:8px;padding:16px}.project-controls .space-actions{display:flex;flex-wrap:wrap;gap:12px;margin:20px 0}.project-controls .project-list{list-style:none;padding:0;display:grid;gap:12px}.project-controls .project-list li{display:flex;align-items:center;gap:16px;flex-wrap:wrap}.project-controls .project-list li>a{flex:1;min-width:8rem}.project-controls .project-list .row{margin:0}.project-controls .project-list .tag{font-size:13px}.space-banner{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 20px;margin:24px 0;background:var(--surface);border:1px solid var(--border);border-radius:8px}.space-banner p{margin:0}.project-controls .filters{padding:20px;background:var(--surface);border:1px solid var(--border);border-radius:8px}.project-controls section>h3{margin-top:0}`;

export const ProjectSql = {
  legacy: `CREATE TEMP TABLE titan_project_import ON COMMIT DROP AS
    WITH tagged AS (
      SELECT r.workspace_id,r.entry_id,r.revision,r.content,
        COALESCE(r.content#>>'{access,projectId}',r.content->>'projectId')::uuid AS project_id,
        first_version.author_id
      FROM titan_catalog_revision r
      JOIN titan_catalog_revision first_version ON first_version.workspace_id=r.workspace_id
        AND first_version.entry_id=r.entry_id AND first_version.revision=1
      WHERE COALESCE(r.content#>>'{access,projectId}',r.content->>'projectId') IS NOT NULL
    ), candidates AS (
      SELECT workspace_id,project_id,author_id AS identity_id,1 AS priority FROM tagged
      UNION ALL
      SELECT t.workspace_id,t.project_id,recipient::uuid,2 FROM tagged t
      JOIN titan_catalog c ON c.workspace_id=t.workspace_id AND c.id=t.entry_id AND c.revision=t.revision,
        jsonb_array_elements_text(COALESCE(t.content#>'{access,writers}','[]'::jsonb)) recipient
      UNION ALL
      SELECT t.workspace_id,t.project_id,recipient::uuid,3 FROM tagged t
      JOIN titan_catalog c ON c.workspace_id=t.workspace_id AND c.id=t.entry_id AND c.revision=t.revision,
        jsonb_array_elements_text(COALESCE(t.content#>'{access,readers}','[]'::jsonb)) recipient
    ), members AS (
      SELECT candidate.workspace_id,candidate.project_id,candidate.identity_id,
        min(priority) AS priority,bool_or(m.active AND m.role IN ('owner','editor')) AS writable
      FROM candidates candidate JOIN titan_membership m
        ON m.workspace_id=candidate.workspace_id AND m.identity_id=candidate.identity_id
      GROUP BY candidate.workspace_id,candidate.project_id,candidate.identity_id
    ) SELECT workspace_id,project_id AS id,jsonb_build_object(
      'workspaceId',workspace_id,'id',project_id,'revision',1,
      'createdBy',min(identity_id::text) FILTER (WHERE priority=1),
      'name','Imported project ' || project_id::text,
      'description','This project keeps existing item IDs and saved versions. Review its members before sharing more work.',
      'active',bool_or(priority=1 AND writable),
      'members',jsonb_agg(jsonb_build_object('identityId',identity_id,
        'role',CASE priority WHEN 1 THEN 'owner' WHEN 2 THEN 'editor' ELSE 'reader' END) ORDER BY identity_id)
    ) AS record FROM members GROUP BY workspace_id,project_id;
    DO $$ BEGIN
      IF EXISTS (SELECT 1 FROM titan_project_import
        WHERE jsonb_array_length(record->'members')>64 OR record->>'createdBy' IS NULL)
      THEN RAISE EXCEPTION 'Review existing project members before this update.'; END IF;
      IF EXISTS (SELECT 1 FROM titan_catalog_revision r
        WHERE COALESCE(r.content#>>'{access,projectId}',r.content->>'projectId') IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM titan_project_import p WHERE p.workspace_id=r.workspace_id
          AND p.id=COALESCE(r.content#>>'{access,projectId}',r.content->>'projectId')::uuid))
      THEN RAISE EXCEPTION 'Restore an existing project owner before this update.'; END IF;
    END $$;
    INSERT INTO titan_project(workspace_id,id,revision,record)
      SELECT workspace_id,id,1,record FROM titan_project_import;
    INSERT INTO titan_project_revision(workspace_id,id,revision,author_id,record)
      SELECT workspace_id,id,1,(record->>'createdBy')::uuid,record FROM titan_project_import;
    INSERT INTO titan_project_member(workspace_id,project_id,identity_id,role)
      SELECT p.workspace_id,p.id,(member->>'identityId')::uuid,member->>'role'
      FROM titan_project_import p,jsonb_array_elements(p.record->'members') member;`,
  schema: `CREATE TABLE titan_project (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),id uuid NOT NULL,
    revision integer NOT NULL CHECK(revision>0),record jsonb NOT NULL,
    PRIMARY KEY(workspace_id,id));
    CREATE TABLE titan_project_revision (
      workspace_id uuid NOT NULL,id uuid NOT NULL,revision integer NOT NULL CHECK(revision>0),
      author_id uuid NOT NULL,record jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY(workspace_id,id,revision),
      FOREIGN KEY(workspace_id,id) REFERENCES titan_project(workspace_id,id));
    CREATE TABLE titan_project_member (
      workspace_id uuid NOT NULL,project_id uuid NOT NULL,identity_id uuid NOT NULL,
      role text NOT NULL CHECK(role IN ('owner','editor','reader')),
      PRIMARY KEY(workspace_id,project_id,identity_id),
      FOREIGN KEY(workspace_id,project_id) REFERENCES titan_project(workspace_id,id),
      FOREIGN KEY(workspace_id,identity_id) REFERENCES titan_membership(workspace_id,identity_id));
    CREATE INDEX titan_project_member_identity ON titan_project_member(workspace_id,identity_id,project_id);
    CREATE TABLE titan_project_context (
      workspace_id uuid NOT NULL,identity_id uuid NOT NULL,context_id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0),project_id uuid,active boolean NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,context_id),
      FOREIGN KEY(workspace_id,identity_id) REFERENCES titan_membership(workspace_id,identity_id),
      FOREIGN KEY(workspace_id,project_id) REFERENCES titan_project(workspace_id,id));
    CREATE TABLE titan_project_context_revision (
      workspace_id uuid NOT NULL,identity_id uuid NOT NULL,context_id uuid NOT NULL,
      revision integer NOT NULL CHECK(revision>0),record jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,context_id,revision),
      FOREIGN KEY(workspace_id,identity_id,context_id)
        REFERENCES titan_project_context(workspace_id,identity_id,context_id));
    CREATE TABLE titan_project_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),identity_id uuid NOT NULL,
      operation text NOT NULL,request_key text NOT NULL,digest text NOT NULL,response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,identity_id,operation,request_key));
    CREATE FUNCTION titan_project_role(space uuid,project uuid,actor uuid)
    RETURNS text LANGUAGE sql STABLE AS $$
      SELECT member.role FROM titan_project_member member
      JOIN titan_membership m ON m.workspace_id=member.workspace_id AND m.identity_id=member.identity_id AND m.active=true
      WHERE member.workspace_id=space AND member.project_id=project AND member.identity_id=actor
      LIMIT 1
    $$;
    CREATE FUNCTION titan_project_can_read(space uuid,project uuid,version integer,actor uuid)
    RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT titan_project_role(space,project,actor) IS NOT NULL AND EXISTS (
        SELECT 1 FROM titan_project_revision r,jsonb_array_elements(r.record->'members') member
        WHERE r.workspace_id=space AND r.id=project AND r.revision=version
          AND member->>'identityId'=actor::text
      )
    $$;
    CREATE FUNCTION titan_project_open(space uuid,project uuid,actor uuid)
    RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT titan_project_role(space,project,actor) IS NOT NULL AND EXISTS (
        SELECT 1 FROM titan_project p WHERE p.workspace_id=space AND p.id=project
          AND p.record->>'active'='true'
      )
    $$;
    CREATE FUNCTION titan_item_in_scope(content jsonb,space uuid,actor uuid,project uuid)
    RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT CASE WHEN project IS NULL THEN
        COALESCE(content#>>'{access,projectId}',content->>'projectId') IS NULL
      ELSE titan_project_open(space,project,actor) AND (
        COALESCE(content#>>'{access,projectId}',content->>'projectId')=project::text
        OR COALESCE(content#>'{access,readerProjects}','[]'::jsonb) ? project::text
        OR COALESCE(content#>'{access,writerProjects}','[]'::jsonb) ? project::text
      ) END
    $$;
    CREATE FUNCTION titan_item_has_grant(content jsonb,space uuid,actor uuid,project uuid)
    RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT COALESCE(content#>'{access,readers}','[]'::jsonb) ? actor::text
        OR COALESCE(content#>'{access,writers}','[]'::jsonb) ? actor::text
        OR (project IS NOT NULL AND titan_project_open(space,project,actor) AND (
          COALESCE(content#>'{access,readerProjects}','[]'::jsonb) ? project::text
          OR COALESCE(content#>'{access,writerProjects}','[]'::jsonb) ? project::text
        ))
    $$;
    CREATE FUNCTION titan_can_read_scoped(space uuid,item uuid,version integer,actor uuid,project uuid)
    RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT EXISTS (
        SELECT 1 FROM titan_catalog_revision first_version
        JOIN titan_catalog_revision selected ON selected.workspace_id=first_version.workspace_id
          AND selected.entry_id=first_version.entry_id AND selected.revision=version
        JOIN titan_catalog c ON c.workspace_id=first_version.workspace_id AND c.id=first_version.entry_id
        JOIN titan_catalog_revision current_version ON current_version.workspace_id=c.workspace_id
          AND current_version.entry_id=c.id AND current_version.revision=c.revision
        WHERE first_version.workspace_id=space AND first_version.entry_id=item AND first_version.revision=1
          AND titan_item_in_scope(selected.content,space,actor,project)
          AND titan_item_in_scope(current_version.content,space,actor,project)
          AND (first_version.author_id=actor OR (
            titan_item_has_grant(selected.content,space,actor,project)
            AND titan_item_has_grant(current_version.content,space,actor,project)
          ))
      )
    $$;
    CREATE FUNCTION titan_selected_project(space uuid,actor uuid,connection uuid)
    RETURNS uuid LANGUAGE sql STABLE AS $$
      SELECT project_id FROM titan_project_context
      WHERE workspace_id=space AND identity_id=actor AND context_id=connection AND active=true
    $$;
    CREATE FUNCTION titan_can_read_context(space uuid,item uuid,version integer,actor uuid,connection uuid)
    RETURNS boolean LANGUAGE sql STABLE AS $$
      SELECT titan_can_read_scoped(space,item,version,actor,titan_selected_project(space,actor,connection))
    $$;`,
  people: `SELECT jsonb_build_object('identityId',member.identity_id,
    'name',COALESCE(person.record->>'name','Workspace member'),
    'role',member.role,'active',account.active) AS record
    FROM titan_project_member member
    JOIN titan_membership account ON account.workspace_id=member.workspace_id
      AND account.identity_id=member.identity_id
    LEFT JOIN LATERAL (
      SELECT record FROM titan_person_revision WHERE workspace_id=member.workspace_id
      AND identity_id=member.identity_id ORDER BY revision DESC LIMIT 1
    ) person ON true
    WHERE member.workspace_id=$1 AND member.project_id=$2
      AND titan_project_role(member.workspace_id,member.project_id,$3::uuid) IS NOT NULL
      AND ($4::uuid IS NULL OR member.identity_id>$4)
      AND strpos(lower(COALESCE(person.record->>'name','Workspace member')),lower($5))>0
    ORDER BY member.identity_id LIMIT $6`,
  read: `SELECT record FROM titan_project WHERE workspace_id=$1 AND id=$2
    AND titan_project_role(workspace_id,id,$3::uuid) IS NOT NULL`,
  list: `SELECT record FROM titan_project WHERE workspace_id=$1
    AND titan_project_role(workspace_id,id,$2::uuid) IS NOT NULL
    AND ($3::uuid IS NULL OR id>$3) AND ($4::boolean IS NULL OR (record->>'active')::boolean=$4)
    AND strpos(lower(record->>'name'),lower($5))>0 ORDER BY id LIMIT $6`,
  history: `SELECT record FROM titan_project_revision WHERE workspace_id=$1 AND id=$2
    AND titan_project_can_read(workspace_id,id,revision,$3::uuid)
    AND ($4::integer IS NULL OR revision<$4) ORDER BY revision DESC LIMIT $5`,
  create: "INSERT INTO titan_project(workspace_id,id,revision,record) VALUES ($1,$2,1,$3::jsonb)",
  update: "UPDATE titan_project SET revision=$3,record=$4::jsonb WHERE workspace_id=$1 AND id=$2",
  save: `INSERT INTO titan_project_revision(workspace_id,id,revision,author_id,record)
    VALUES ($1,$2,$3,$4,$5::jsonb)`,
  replay: `SELECT digest,response FROM titan_project_request
    WHERE workspace_id=$1 AND identity_id=$2 AND operation=$3 AND request_key=$4`,
  requestSave: `INSERT INTO titan_project_request(workspace_id,identity_id,operation,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
  member:
    "SELECT role FROM titan_membership WHERE workspace_id=$1 AND identity_id=$2 AND active=true",
  membersClear: "DELETE FROM titan_project_member WHERE workspace_id=$1 AND project_id=$2",
  memberSave: `INSERT INTO titan_project_member(workspace_id,project_id,identity_id,role)
    VALUES ($1,$2,$3,$4)`,
  strandedOwners: `SELECT count(*)::integer AS count FROM titan_project p
    WHERE p.workspace_id=$1 AND p.record->>'active'='true'
    AND EXISTS (SELECT 1 FROM titan_project_member affected WHERE affected.workspace_id=p.workspace_id
      AND affected.project_id=p.id AND affected.identity_id=$2)
    AND NOT EXISTS (SELECT 1 FROM titan_project_member member
      JOIN titan_membership m ON m.workspace_id=member.workspace_id AND m.identity_id=member.identity_id
      WHERE member.workspace_id=p.workspace_id AND member.project_id=p.id
        AND member.role='owner' AND m.active=true AND m.role IN ('owner','editor'))`,
  context: `SELECT jsonb_build_object('workspaceId',workspace_id,'identityId',identity_id,
    'contextId',context_id,'revision',revision,'projectId',project_id,'active',active) AS record
    FROM titan_project_context WHERE workspace_id=$1 AND identity_id=$2 AND context_id=$3`,
  contexts: `SELECT jsonb_build_object('workspaceId',workspace_id,'identityId',identity_id,
    'contextId',context_id,'revision',revision,'projectId',project_id,'active',active) AS record
    FROM titan_project_context WHERE workspace_id=$1 AND identity_id=$2
    AND ($3::uuid IS NULL OR context_id>$3) ORDER BY context_id LIMIT $4`,
  contextCount: `SELECT count(*)::integer AS count FROM titan_project_context
    WHERE workspace_id=$1 AND identity_id=$2 AND active=true`,
  contextSave: `INSERT INTO titan_project_context(workspace_id,identity_id,context_id,revision,project_id,active)
    VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT(workspace_id,identity_id,context_id)
    DO UPDATE SET revision=EXCLUDED.revision,project_id=EXCLUDED.project_id,active=EXCLUDED.active`,
  contextHistory: `INSERT INTO titan_project_context_revision(workspace_id,identity_id,context_id,revision,record)
    VALUES ($1,$2,$3,$4,$5::jsonb)`,
  contextRevisions: `SELECT record FROM titan_project_context_revision
    WHERE workspace_id=$1 AND identity_id=$2 AND context_id=$3
    AND ($4::integer IS NULL OR revision<$4) ORDER BY revision DESC LIMIT $5`,
  events: `WITH event_window AS (
    SELECT * FROM titan_event WHERE workspace_id=$1 AND sequence>$2::bigint
    ORDER BY sequence LIMIT $3
  ), visible AS (
    SELECT sequence,jsonb_build_object('sequence',sequence::text,'workspaceId',workspace_id,
      'authorId',identity_id,'action',action,'entryId',entry_id,'revision',revision) AS event
    FROM event_window WHERE (action IN ('projects.create','projects.update')
      AND titan_project_can_read(workspace_id,entry_id,revision,$4::uuid))
      OR (action IN ('projects.select','projects.release') AND identity_id=$4::uuid)
  ) SELECT jsonb_build_object(
    'events',COALESCE((SELECT jsonb_agg(event ORDER BY sequence) FROM visible),'[]'::jsonb),
    'cursor',COALESCE((SELECT max(sequence)::text FROM event_window),$2::text)
  ) AS page`,
} as const;
