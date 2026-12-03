export const PostgresLimit = {
  Connections: 8,
  ConnectionSeconds: 5,
  IdleSeconds: 30,
  LifetimeSeconds: 600,
  CloseSeconds: 5,
  Migrations: 256,
  MigrationBytes: 262_144,
  PlanBytes: 4_194_304,
  UrlCharacters: 4096,
} as const;

export const PostgresConnection = {
  Adapter: "postgres",
  Protocol: /^postgres(?:ql)?:\/\//,
} as const;

export const PostgresMigrationSql = {
  ReadinessTimeout: "SELECT set_config('statement_timeout', '1000', true)",
  Timeout: "SELECT set_config('statement_timeout', '30000', true)",
  LockTimeout: "SELECT set_config('lock_timeout', '5000', true)",
  Lock: "SELECT pg_advisory_xact_lock(7216846497083827000::bigint)",
  Schema: "CREATE SCHEMA IF NOT EXISTS titan_control",
  Ledger:
    "CREATE TABLE IF NOT EXISTS titan_control.migrations (version integer PRIMARY KEY CHECK (version BETWEEN 1 AND 256), digest text NOT NULL CHECK (digest ~ '^[0-9a-f]{64}$'), applied_at timestamptz NOT NULL DEFAULT clock_timestamp())",
  Read: "SELECT version, digest FROM titan_control.migrations ORDER BY version LIMIT 257",
  Executor:
    "CREATE OR REPLACE FUNCTION titan_control.execute_migration(source text) RETURNS void LANGUAGE plpgsql AS $titan$ BEGIN EXECUTE source; END $titan$",
  ExecutorPrivate: "REVOKE ALL ON FUNCTION titan_control.execute_migration(text) FROM PUBLIC",
  Execute: "SELECT titan_control.execute_migration($1)",
  Insert: "INSERT INTO titan_control.migrations (version, digest) VALUES ($1, $2)",
} as const;

export enum PostgresFailure {
  Closed = "postgres_closed",
  Busy = "postgres_migration_busy",
  MigrationSource = "postgres_migration_source",
  MigrationHistory = "postgres_migration_history",
  MigrationFailed = "postgres_migration_failed",
}
