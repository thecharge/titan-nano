export const PostgresMessage = {
  Closed: "The PostgreSQL connection owner is closed.",
  Busy: "A PostgreSQL migration is already running for this connection owner.",
  MigrationSource: "The migration source does not match its declared digest.",
  MigrationHistory: "The PostgreSQL migration history does not match this service version.",
  MigrationFailed: "The PostgreSQL migration did not complete. Readiness remains blocked.",
  FixtureInitialization: "The isolated PostgreSQL test database could not be initialized.",
  FixtureReadiness: "The isolated PostgreSQL test database did not become ready.",
} as const;
