export const AuthMode = { local: "local", jwt: "jwt" } as const;
export const AuthOperations = {
  read: "access.read",
  update: "access.update",
  history: "access.history",
} as const;
export const AuthTools = {
  [AuthOperations.read]: "access_read",
  [AuthOperations.update]: "access_update",
  [AuthOperations.history]: "access_history",
} as const;
export const AuthSettings = {
  algorithms: ["RS256", "ES256"],
  rsa: "RSA",
  ec: "EC",
  curve: "P-256",
  exponent: "AQAB",
  signature: "sig",
  verify: "verify",
  rsaAlgorithm: "RS256",
  ecAlgorithm: "ES256",
  keys: 8,
  keyId: 128,
  audience: 256,
  tokenBytes: 8192,
  maximumAge: 3600,
  clockTolerance: 5,
  rsaBytes: 256,
  rsaMaximumBytes: 1024,
  coordinateBytes: 32,
  base64url: "base64url",
  base64urlPattern: /^[A-Za-z0-9_-]+$/,
  authorization: "authorization",
  bearer: "Bearer ",
  bearerPattern: /^Bearer /i,
  cookie: "cookie",
  cookieName: "titan_access",
  separator: ";",
  equals: "=",
  loginPath: "/login",
  logoutPath: "/logout",
  tokenField: "token",
  cookieHeader: "set-cookie",
  location: "location",
  redirect: 303,
  view: "access",
  href: "/dashboard?view=access",
  cookiePath: "/",
  claims: ["iss", "aud", "sub", "iat", "exp"],
} as const;
export const AuthSql = {
  readLock: "SELECT pg_advisory_xact_lock_shared(hashtextextended($1,3))",
  member: `SELECT m.role FROM titan_membership m LEFT JOIN LATERAL (
      SELECT revision,policy FROM titan_access_revision WHERE workspace_id=m.workspace_id
      ORDER BY revision DESC LIMIT 1
    ) a ON true WHERE m.workspace_id=$1 AND m.identity_id=$2 AND m.active
    AND ($3::integer IS NULL OR (COALESCE(a.revision,0)=$3
      AND COALESCE(a.policy->>'mode','local')=$4 AND ($4='local' OR (
        a.policy->>'issuer'=$5 AND clock_timestamp()<to_timestamp($7::double precision/1000)
        AND EXISTS (SELECT 1 FROM titan_subject_binding b WHERE b.workspace_id=m.workspace_id
          AND b.identity_id=m.identity_id AND b.issuer=$5 AND b.subject=$6 AND b.active)))))`,
  schema: `CREATE TABLE titan_access_bootstrap (
    workspace_id uuid PRIMARY KEY REFERENCES titan_workspace(id), identity_id uuid NOT NULL,
    FOREIGN KEY(workspace_id,identity_id) REFERENCES titan_membership(workspace_id,identity_id));
    CREATE TABLE titan_access_revision (
      workspace_id uuid NOT NULL REFERENCES titan_workspace(id),revision integer NOT NULL CHECK(revision>0),
      author_id uuid NOT NULL,request_key text NOT NULL,digest text NOT NULL,policy jsonb NOT NULL,owner_subject text,
      created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(workspace_id,revision),
      UNIQUE(workspace_id,author_id,request_key));`,
  bootstrap: `INSERT INTO titan_access_bootstrap(workspace_id,identity_id) VALUES ($1,$2)
    ON CONFLICT DO NOTHING`,
  bootstrapRead: `SELECT identity_id::text AS "identityId" FROM titan_access_bootstrap WHERE workspace_id=$1`,
  latest: `SELECT revision,policy,owner_subject AS "ownerSubject" FROM titan_access_revision WHERE workspace_id=$1 ORDER BY revision DESC LIMIT 1`,
  replay: `SELECT revision,policy,owner_subject AS "ownerSubject",digest FROM titan_access_revision WHERE workspace_id=$1 AND author_id=$2 AND request_key=$3`,
  save: `INSERT INTO titan_access_revision(workspace_id,revision,author_id,request_key,digest,policy,owner_subject)
    VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7)`,
  history: `SELECT revision,policy,owner_subject AS "ownerSubject" FROM titan_access_revision WHERE workspace_id=$1
    AND ($2::integer IS NULL OR revision<$2) ORDER BY revision DESC LIMIT $3`,
  ownerBinding: `SELECT b.identity_id::text AS "identityId" FROM titan_subject_binding b
    JOIN titan_membership m ON m.workspace_id=b.workspace_id AND m.identity_id=b.identity_id
    WHERE b.workspace_id=$1 AND b.issuer=$2 AND b.subject=$3 AND b.active AND m.active AND m.role='owner'`,
  anyOwner:
    "SELECT identity_id FROM titan_membership WHERE workspace_id=$1 AND active AND role='owner' LIMIT 1",
  reachable: `SELECT b.identity_id FROM titan_subject_binding b JOIN titan_membership m
    ON m.workspace_id=b.workspace_id AND m.identity_id=b.identity_id
    WHERE b.workspace_id=$1 AND b.issuer=$2 AND b.subject=$3 AND b.active AND m.active AND m.role='owner' LIMIT 1`,
} as const;
