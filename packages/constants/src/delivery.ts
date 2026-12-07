export const DeliveryCheck = {
  package: "package",
  registry: "registry",
} as const;
export const DeliveryChecks = [DeliveryCheck.package, DeliveryCheck.registry] as const;
export const DeliverySettings = {
  readinessBytes: 65536,
  test: "test",
  arguments: ["--coverage", "--coverage-reporter=lcov", "--coverage-dir=coverage"],
  coverage: ["run", "check:coverage"],
  documentation: ["run", "check:documentation-package"],
  release: ["run", "check:release"],
  database: "postgres://titan_fixture@127.0.0.1:65439/titan_test",
  databaseQuery: "SELECT 1 AS ready",
  chrome: "/usr/bin/google-chrome",
  node: "node",
  checkFiles: {
    package: [
      "testing/e2e/commands/build.test.ts",
      "testing/e2e/commands/package.test.ts",
      "testing/e2e/commands/installation.test.ts",
      "testing/e2e/commands/lifecycle.test.ts",
      "testing/e2e/server/installed-sdk.test.ts",
      "testing/e2e/server/native-clients.test.ts",
      "testing/e2e/server/dashboard.test.ts",
      "testing/e2e/server/dashboard-docs.test.ts",
      "testing/e2e/server/accessibility.test.ts",
      "testing/e2e/server/contracts.test.ts",
    ],
    registry: [
      "testing/e2e/server/installed-sdk.test.ts",
      "testing/e2e/commands/package.test.ts",
      "testing/e2e/commands/installation.test.ts",
    ],
  },
} as const;

export const DeliveryDatabase = {
  schemaPattern: /^titan_verify_[a-z0-9]{1,32}$/,
  schemaOption: "options",
  searchPath: "-c search_path=",
  createSchema: "SELECT format('CREATE SCHEMA IF NOT EXISTS %I', $1::text) AS statement",
  databaseExists: "SELECT 1 FROM pg_database WHERE datname=$1",
  createDatabase: "SELECT format('CREATE DATABASE %I', $1::text) AS statement",
  grantDatabase:
    "SELECT format('GRANT CREATE ON DATABASE %I TO titan_fixture', $1::text) AS statement",
  statementColumn: "statement",
  path: "/",
  administrator: "postgres://titan_test@127.0.0.1:65439/titan_test",
  prepare: `DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='titan_fixture') THEN
      CREATE ROLE titan_fixture LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION;
      COMMENT ON ROLE titan_fixture IS 'Titan owned local verification role';
    ELSIF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='titan_fixture' AND NOT rolsuper
      AND NOT rolcreatedb AND NOT rolcreaterole AND NOT rolinherit AND NOT rolreplication
      AND shobj_description(oid,'pg_authid')='Titan owned local verification role') THEN
      RAISE EXCEPTION 'The verification role is not owned by this test setup.';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_auth_members membership JOIN pg_roles role
      ON role.oid=membership.member WHERE role.rolname='titan_fixture') THEN
      RAISE EXCEPTION 'The verification role must have no other roles.';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_namespace WHERE nspname='titan_fixture') THEN
      CREATE SCHEMA titan_fixture AUTHORIZATION titan_fixture;
    ELSIF NOT EXISTS (SELECT 1 FROM pg_namespace namespace JOIN pg_roles owner
      ON owner.oid=namespace.nspowner WHERE namespace.nspname='titan_fixture' AND owner.rolname='titan_fixture') THEN
      RAISE EXCEPTION 'The verification schema has a different owner.';
    END IF;
  END $$;
  GRANT CREATE ON DATABASE titan_test TO titan_fixture;
  ALTER ROLE titan_fixture IN DATABASE titan_test SET search_path TO titan_fixture;`,
  inspect: `SELECT current_user AS actor,current_schema() AS schema,
    has_table_privilege(current_user,'public.titan_workspace','INSERT') AS public_write`,
} as const;
