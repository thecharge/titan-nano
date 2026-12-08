export const FeatureFields = {
  catalogWritesEnabled: "catalogWritesEnabled",
  skillDiscoveryEnabled: "skillDiscoveryEnabled",
  eventsEnabled: "eventsEnabled",
} as const;
export const FeatureControl = { on: "true", off: "false" } as const;
export const FeatureOperations = [
  {
    key: FeatureFields.catalogWritesEnabled,
    operations: ["catalog.create", "catalog.update", "catalog.delete"],
  },
  { key: FeatureFields.skillDiscoveryEnabled, operations: ["skills.list", "skills.read"] },
  {
    key: FeatureFields.eventsEnabled,
    operations: ["events.read", "runs.events", "people.events", "projects.events"],
  },
] as const;
export const SettingsControl = {
  view: "settings",
  href: "/dashboard?view=settings",
  pending: "not-implemented",
  workspace: "workspace",
  maximumHistory: 50,
  refreshMs: 250,
  maximumChanges: 64,
} as const;
export const SettingsFields = {
  dashboardPageSize: "dashboardPageSize",
  eventPollMs: "eventPollMs",
  eventMaxStreams: "eventMaxStreams",
  requestLimit: "requestLimit",
  requestWindowMs: "requestWindowMs",
} as const;
export const SettingsDefaults = {
  dashboardPageSize: 20,
  eventPollMs: 1000,
  eventMaxStreams: 32,
  requestLimit: 10000,
  requestWindowMs: 60000,
  catalogWritesEnabled: true,
  skillDiscoveryEnabled: true,
  eventsEnabled: true,
} as const;
export const IntegrationProfiles = ["github", "gitlab", "jira", "slack"] as const;
export const SettingsTable = {
  name: "titan_settings_revision",
  workspaceId: "workspace_id",
  revision: "revision",
  authorId: "author_id",
  requestKey: "request_key",
  digest: "digest",
  values: "values",
  changed: "changed",
  createdAt: "created_at",
  timeText: "created_at::text",
  jsonType: "jsonb",
} as const;
export const SettingsSql = {
  lock: "SELECT pg_advisory_xact_lock(hashtextextended($1,1))",
  schema: `CREATE TABLE IF NOT EXISTS titan_settings_revision (
    workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
    revision integer NOT NULL CHECK (revision > 0),
    author_id uuid NOT NULL,
    request_key text NOT NULL,
    digest text NOT NULL,
    values jsonb NOT NULL,
    changed jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (workspace_id,revision),
    UNIQUE (workspace_id,author_id,request_key)
  );`,
} as const;
