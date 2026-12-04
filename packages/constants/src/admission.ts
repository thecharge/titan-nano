export const AdmissionSql = {
  schema: `CREATE TABLE titan_request_window (
    workspace_id uuid NOT NULL,
    identity_id uuid NOT NULL,
    started_at timestamptz NOT NULL,
    used integer NOT NULL CHECK (used BETWEEN 1 AND 100001),
    PRIMARY KEY (workspace_id,identity_id),
    FOREIGN KEY (workspace_id,identity_id)
      REFERENCES titan_membership(workspace_id,identity_id) ON DELETE CASCADE
  );`,
  consume: `INSERT INTO titan_request_window AS current
    (workspace_id,identity_id,started_at,used) VALUES ($1,$2,clock_timestamp(),1)
    ON CONFLICT (workspace_id,identity_id) DO UPDATE SET
      used=CASE WHEN current.started_at + $3 * interval '1 millisecond' <= EXCLUDED.started_at
        THEN 1 ELSE current.used+1 END,
      started_at=CASE WHEN current.started_at + $3 * interval '1 millisecond' <= EXCLUDED.started_at
        THEN EXCLUDED.started_at ELSE current.started_at END
    WHERE current.used < $4
      OR current.started_at + $3 * interval '1 millisecond' <= EXCLUDED.started_at
    RETURNING
      greatest(1,ceil(extract(epoch FROM
        (started_at + $3 * interval '1 millisecond' - clock_timestamp()))))::integer
        AS "retryAfterSeconds"`,
  retry: `SELECT greatest(1,ceil(extract(epoch FROM
    (started_at + $3 * interval '1 millisecond' - clock_timestamp()))))::integer
      AS "retryAfterSeconds" FROM titan_request_window WHERE workspace_id=$1 AND identity_id=$2`,
} as const;
