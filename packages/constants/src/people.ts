export const PeopleOperations = {
  me: "people.me",
  read: "people.read",
  list: "people.list",
  update: "people.update",
  history: "people.history",
  events: "people.events",
} as const;
export const PeopleTools = {
  [PeopleOperations.me]: "people_me",
  [PeopleOperations.read]: "people_read",
  [PeopleOperations.list]: "people_list",
  [PeopleOperations.update]: "people_update",
  [PeopleOperations.history]: "people_history",
  [PeopleOperations.events]: "people_events",
} as const;
export const PeopleSettings = {
  bindings: 8,
  issuerLength: 1024,
  subjectLength: 512,
  nameLength: 160,
  history: 100,
  view: "people",
  href: "/dashboard?view=people",
  topic: "people",
  topicField: "topic",
  empty: "",
  selected: "&id=",
  next: "&after=",
  active: "true",
  inactive: "false",
  bindingsBytes: 16384,
} as const;
export const PeopleSql = {
  schema: `CREATE TABLE IF NOT EXISTS titan_person_revision (
    workspace_id uuid NOT NULL,identity_id uuid NOT NULL,
    revision integer NOT NULL CHECK(revision>0),author_id uuid NOT NULL,
    record jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY(workspace_id,identity_id,revision),
    FOREIGN KEY(workspace_id,identity_id) REFERENCES titan_membership(workspace_id,identity_id));
    CREATE TABLE IF NOT EXISTS titan_person_request (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),author_id uuid NOT NULL,
      request_key text NOT NULL,digest text NOT NULL,response jsonb NOT NULL,
      PRIMARY KEY(workspace_id,author_id,request_key));
    CREATE TABLE IF NOT EXISTS titan_subject_binding (
      workspace_id uuid NOT NULL,issuer text NOT NULL,subject text NOT NULL,
      identity_id uuid NOT NULL,active boolean NOT NULL,
      PRIMARY KEY(workspace_id,issuer,subject),
      FOREIGN KEY(workspace_id,identity_id) REFERENCES titan_membership(workspace_id,identity_id));`,
  lock: "SELECT pg_advisory_xact_lock(hashtextextended($1,3))",
  read: `SELECT jsonb_build_object('workspaceId',m.workspace_id,'identityId',m.identity_id,
    'revision',COALESCE((r.record->>'revision')::integer,0),
    'name',COALESCE(r.record->>'name','Workspace member'),
    'role',m.role,'active',m.active,'bindings',COALESCE(r.record->'bindings','[]'::jsonb)) AS record
    FROM titan_membership m LEFT JOIN LATERAL (
      SELECT record FROM titan_person_revision WHERE workspace_id=m.workspace_id
      AND identity_id=m.identity_id ORDER BY revision DESC LIMIT 1
    ) r ON true WHERE m.workspace_id=$1 AND m.identity_id=$2`,
  list: `SELECT identity_id::text AS "identityId" FROM titan_membership
    WHERE workspace_id=$1 AND ($2::uuid IS NULL OR identity_id>$2)
    ORDER BY identity_id LIMIT $3`,
  replay: `SELECT digest,response FROM titan_person_request
    WHERE workspace_id=$1 AND author_id=$2 AND request_key=$3`,
  requestSave: `INSERT INTO titan_person_request(workspace_id,author_id,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5::jsonb)`,
  save: `INSERT INTO titan_person_revision(workspace_id,identity_id,revision,author_id,record)
    VALUES ($1,$2,$3,$4,$5::jsonb)`,
  membership: `INSERT INTO titan_membership(workspace_id,identity_id,role,active)
    VALUES ($1,$2,$3,$4) ON CONFLICT(workspace_id,identity_id)
    DO UPDATE SET role=EXCLUDED.role,active=EXCLUDED.active`,
  otherOwners: `SELECT identity_id FROM titan_membership
    WHERE workspace_id=$1 AND identity_id<>$2 AND active=true AND role='owner' LIMIT 1`,
  deactivateBindings: `UPDATE titan_subject_binding SET active=false
    WHERE workspace_id=$1 AND identity_id=$2`,
  bind: `INSERT INTO titan_subject_binding(workspace_id,issuer,subject,identity_id,active)
    VALUES ($1,$2,$3,$4,true) ON CONFLICT(workspace_id,issuer,subject)
    DO UPDATE SET active=true WHERE titan_subject_binding.identity_id=EXCLUDED.identity_id
    RETURNING identity_id`,
  resolve: `SELECT b.identity_id::text AS "identityId" FROM titan_subject_binding b
    JOIN titan_membership m ON m.workspace_id=b.workspace_id AND m.identity_id=b.identity_id
    WHERE b.workspace_id=$1 AND b.issuer=$2 AND b.subject=$3 AND b.active=true AND m.active=true`,
  history: `SELECT record FROM titan_person_revision WHERE workspace_id=$1 AND identity_id=$2
    AND ($3::integer IS NULL OR revision<$3) ORDER BY revision DESC LIMIT $4`,
  events: `WITH event_window AS (
    SELECT * FROM titan_event WHERE workspace_id=$1 AND sequence>$2::bigint
    ORDER BY sequence LIMIT $3
  ), visible AS (
    SELECT sequence,jsonb_build_object('sequence',sequence::text,'workspaceId',workspace_id,
      'authorId',identity_id,'action',action,'entryId',entry_id,'revision',revision) AS event
    FROM event_window WHERE action='people.update'
  ) SELECT jsonb_build_object(
    'events',COALESCE((SELECT jsonb_agg(event ORDER BY sequence) FROM visible),'[]'::jsonb),
    'cursor',COALESCE((SELECT max(sequence)::text FROM event_window),$2::text)
  ) AS page`,
} as const;
