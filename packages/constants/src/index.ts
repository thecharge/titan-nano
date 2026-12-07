import { AdapterOperations, AdapterSql } from "./adapters.ts";
import { AdmissionSql } from "./admission.ts";
import { ArtifactIndexSql } from "./artifact-index.ts";
import { ArtifactOperations, ArtifactRootSql } from "./artifact-roots.ts";
import { ArtifactTransferOperations, ArtifactTransferSql } from "./artifact-transfers.ts";
import { AuthOperations, AuthSql } from "./auth.ts";
import { Authoring } from "./authoring.ts";
import { AutomationOperations, AutomationSql } from "./automations.ts";
import { CalibrationOperations, CalibrationSql } from "./calibration.ts";
import { CampaignOperations, CampaignSql } from "./campaigns.ts";
import { ItemAccessSql } from "./catalog-access.ts";
import { ComponentRuntimeOperations, ComponentRuntimeSql } from "./component-runtime.ts";
import { DemandOperations, DemandSql } from "./demands.ts";
import { ExecutorOperations, ExecutorSql } from "./executors.ts";
import { ExtensionOperations, ExtensionSql } from "./extensions.ts";
import { FederationOperations, FederationSql } from "./federation.ts";
import { IngestionOperations, IngestionSql } from "./ingestion.ts";
import { OrgOperations, OrgSql } from "./organizations.ts";
import { PeopleOperations, PeopleSql } from "./people.ts";
import { PlatformOperations, PlatformSql } from "./platform.ts";
import { ProjectOperations, ProjectSql } from "./projects.ts";
import { ServerRelease } from "./release.ts";
import { ReliabilityOperations, ReliabilitySql } from "./reliability.ts";
import { RunOperations, RunSql } from "./runs.ts";
import { ScriptExecutionOperations, ScriptExecutionSql } from "./scripts.ts";
import { SettingsSql } from "./settings.ts";
import { SpaceOperations, SpaceSql } from "./spaces.ts";
import { SpecOperations, SpecSql } from "./specs.ts";
import { SteeringOperations, SteeringSql } from "./steering.ts";
import { Support } from "./support.ts";
import { UpgradeOperations, UpgradeSql } from "./upgrades.ts";
import { VerificationOperations, VerificationSql } from "./verification.ts";

export * from "./parallel.ts";
export const CatalogKind = {
  knowledge: "knowledge",
  skill: "skill",
  persona: "persona",
  workflow: "workflow",
  component: "component",
  script: "script",
  template: "template",
} as const;

export const CatalogKinds = [
  CatalogKind.knowledge,
  CatalogKind.skill,
  CatalogKind.persona,
  CatalogKind.workflow,
  CatalogKind.component,
  CatalogKind.script,
  CatalogKind.template,
] as const;

export const KnowledgeScope = { user: "user", project: "project" } as const;
export const KnowledgeScopes = [KnowledgeScope.user, KnowledgeScope.project] as const;
export const CatalogState = { draft: "draft", retired: "retired" } as const;
export const TrustState = { unassessed: "unassessed" } as const;
export const CatalogAction = {
  create: "catalog.create",
  update: "catalog.update",
  delete: "catalog.delete",
} as const;
export const BuiltinCatalog = {
  workSkillId: "d58f6dc9-fb18-4112-8e55-8003ddf23fcb",
  workSkillKey: "titan-builtin-work-skill-v1",
} as const;
export const AccessRole = { owner: "owner", editor: "editor", reader: "reader" } as const;
export const AccessRoles = [AccessRole.owner, AccessRole.editor, AccessRole.reader] as const;
export const OperationName = {
  templateRender: Authoring.render,
  support: Support.operation,
  about: "about",
  capabilities: "capabilities.list",
  capabilitiesDescribe: "capabilities.describe",
  ...CatalogAction,
  get: "catalog.get",
  list: "catalog.list",
  search: "catalog.search",
  skillsList: "skills.list",
  skillsRead: "skills.read",
  eventsRead: "events.read",
  telemetryRead: "telemetry.read",
  settingsRead: "settings.read",
  settingsPreview: "settings.preview",
  settingsUpdate: "settings.update",
  settingsHistory: "settings.history",
} as const;
export const McpToolName = {
  [Authoring.render]: Authoring.tool,
  [Support.operation]: Support.tool,
  [OperationName.about]: "about",
  [OperationName.capabilities]: "capabilities_list",
  [OperationName.capabilitiesDescribe]: "capabilities_describe",
  [OperationName.create]: "catalog_create",
  [OperationName.update]: "catalog_update",
  [OperationName.delete]: "catalog_delete",
  [OperationName.get]: "catalog_get",
  [OperationName.list]: "catalog_list",
  [OperationName.search]: "catalog_search",
  [OperationName.skillsList]: "skills_list",
  [OperationName.skillsRead]: "skills_read",
  [OperationName.eventsRead]: "events_read",
  [OperationName.telemetryRead]: "telemetry_read",
  [OperationName.settingsRead]: "settings_read",
  [OperationName.settingsPreview]: "settings_preview",
  [OperationName.settingsUpdate]: "settings_update",
  [OperationName.settingsHistory]: "settings_history",
} as const;
export const Discovery = {
  path: "/capabilities",
  query: "query",
  get: "capabilities.info",
  version: 1,
  limit: 50,
  maximum: 250,
  maximumOffset: 10000,
  searchLength: 100,
  domainSeparator: ".",
  coreDomain: "core",
  maxDescribe: 32,
  propertiesKey: "properties",
  requiredKey: "required",
  hashAlgorithm: "sha256",
  hashEncoding: "hex",
} as const;
export const EventOperations: ReadonlySet<string> = new Set([
  ProjectOperations.events,
  OperationName.eventsRead,
  RunOperations.events,
  PeopleOperations.events,
]);
export const OwnerOperations: ReadonlySet<string> = new Set([
  ArtifactOperations.registerRoot,
  ...Object.values(AuthOperations),
  PeopleOperations.read,
  PeopleOperations.list,
  PeopleOperations.update,
  PeopleOperations.history,
  PeopleOperations.events,
  OperationName.settingsRead,
  OperationName.settingsPreview,
  OperationName.settingsUpdate,
  OperationName.settingsHistory,
]);
export const WriteOperations: ReadonlySet<string> = new Set([
  ProjectOperations.create,
  ProjectOperations.update,
  ...Object.values(CatalogAction),
  RunOperations.start,
  RunOperations.claim,
  RunOperations.renew,
  RunOperations.finish,
  RunOperations.challenge,
  RunOperations.arbitrate,
  RunOperations.request,
  RunOperations.answer,
  RunOperations.cancel,
  RunOperations.stop,
  RunOperations.executeChain,
  CampaignOperations.create,
  CampaignOperations.update,
  CampaignOperations.approve,
  CampaignOperations.reserve,
  CampaignOperations.control,
  CampaignOperations.decide,
  SpecOperations.create,
  SpecOperations.update,
  SpecOperations.transition,
  SpecOperations.backlogCreate,
  SpecOperations.backlogPrioritize,
  SpecOperations.backlogDispatch,
  SpecOperations.releasePrepare,
  SpecOperations.incidentRecord,
  SpaceOperations.channelCreate,
  SpaceOperations.channelPost,
  SpaceOperations.boardCreate,
  SpaceOperations.boardUpdate,
  IngestionOperations.submit,
  IngestionOperations.evaluate,
  IngestionOperations.corroborate,
  IngestionOperations.publish,
  IngestionOperations.retract,
  CalibrationOperations.datasetSave,
  CalibrationOperations.evaluate,
  CalibrationOperations.policyUpdate,
  SteeringOperations.open,
  SteeringOperations.direct,
  SteeringOperations.ack,
  AutomationOperations.create,
  AutomationOperations.update,
  AutomationOperations.copy,
  AutomationOperations.activate,
  AutomationOperations.scheduleCreate,
  AutomationOperations.scheduleUpdate,
  AutomationOperations.scheduleControl,
  AutomationOperations.signal,
  AutomationOperations.admitDue,
  AutomationOperations.runAction,
  ArtifactTransferOperations.uploadStart,
  ArtifactTransferOperations.uploadComplete,
  ArtifactTransferOperations.uploadCancel,
  ArtifactTransferOperations.updateMetadata,
  ArtifactTransferOperations.remove,
  ArtifactTransferOperations.recover,
  DemandOperations.create,
  DemandOperations.dispatch,
  DemandOperations.packet,
  DemandOperations.release,
  ExtensionOperations.install,
  ExtensionOperations.update,
  ExtensionOperations.remove,
  ExtensionOperations.ingress,
  FederationOperations.join,
  FederationOperations.succeed,
  FederationOperations.linkState,
  FederationOperations.sync,
  FederationOperations.retract,
  UpgradeOperations.check,
  UpgradeOperations.policy,
  UpgradeOperations.run,
  ScriptExecutionOperations.execute,
  ComponentRuntimeOperations.invoke,
  ComponentRuntimeOperations.recover,
  ComponentRuntimeOperations.importApply,
  ExecutorOperations.register,
  ExecutorOperations.enqueue,
  ExecutorOperations.claim,
  ExecutorOperations.checkpoint,
  ExecutorOperations.complete,
  ExecutorOperations.reconcile,
  ReliabilityOperations.registerContent,
  ReliabilityOperations.mergePlan,
  ReliabilityOperations.mergeApply,
  ReliabilityOperations.mergeUndo,
  ReliabilityOperations.jobRecord,
  ReliabilityOperations.jobReplay,
  ReliabilityOperations.causeCheck,
  OrgOperations.catalogSave,
  OrgOperations.onboard,
  OrgOperations.memberAction,
  OrgOperations.billingApply,
  OrgOperations.lifecycle,
  AdapterOperations.register,
  AdapterOperations.rotateToken,
  AdapterOperations.webhookIngest,
  AdapterOperations.dispatch,
  PlatformOperations.operationStart,
  PlatformOperations.operationUpdate,
  PlatformOperations.starterSync,
  PlatformOperations.starterEdit,
  PlatformOperations.starterRemove,
  PlatformOperations.starterReset,
  VerificationOperations.verify,
  VerificationOperations.publish,
]);
export const ServerSettings = {
  stopMethod: "stop",
  toolNames: "x-titan-mcp-tool",
  unavailable: 503,
  rateLimited: 429,
  empty: "",
  name: "titan",
  version: ServerRelease.version,
  openapiVersion: "3.1.1",
  host: "127.0.0.1",
  containerHost: "0.0.0.0",
  fileCommand: "serve-config",
  configurationBytes: 65536,
  localHosts: new Set(["127.0.0.1", "localhost", "[::1]"]),
  mcpPath: "/mcp",
  openapiPath: "/openapi.json",
  apiPrefix: "/api/",
  post: "POST",
  get: "GET",
  origin: "origin",
  json: "application/json",
  responseCode: "200",
  description: "description",
  text: "text",
  bodyLimit: 1048576,
  success: 200,
  invalid: 400,
  denied: 403,
  missing: 404,
  methodDenied: 405,
  allow: "allow",
  conflict: 409,
  failure: 500,
  defaultPort: 7733,
  serveCommand: "serve",
  configCommand: "check-config",
  interrupt: "SIGINT",
  terminate: "SIGTERM",
  postgresProtocols: new Set(["postgres:", "postgresql:"]),
} as const;
export const ErrorCode = {
  internal: "INTERNAL_ERROR",
  unavailable: "UNAVAILABLE",
  rateLimited: "REQUEST_LIMIT",
  invalidResponse: "INVALID_RESPONSE",
  apiVersion: "UNSUPPORTED_API_VERSION",
  denied: "ACCESS_DENIED",
  conflict: "REVISION_CONFLICT",
  missing: "NOT_FOUND",
  invalid: "INVALID_INPUT",
  dependencies: "INVALID_DEPENDENCIES",
} as const;
export const ErrorStatus = {
  [ErrorCode.internal]: ServerSettings.failure,
  [ErrorCode.unavailable]: ServerSettings.unavailable,
  [ErrorCode.rateLimited]: ServerSettings.rateLimited,
  [ErrorCode.invalidResponse]: ServerSettings.failure,
  [ErrorCode.apiVersion]: ServerSettings.invalid,
  [ErrorCode.denied]: ServerSettings.denied,
  [ErrorCode.conflict]: ServerSettings.conflict,
  [ErrorCode.missing]: ServerSettings.missing,
  [ErrorCode.invalid]: ServerSettings.invalid,
  [ErrorCode.dependencies]: ServerSettings.conflict,
} as const;
export const Limits = {
  title: 160,
  instructions: 65536,
  references: 64,
  steps: 128,
  page: 100,
  requestKey: 128,
  sourceBytes: 524288,
} as const;

export const FileEncoding = { Utf8: "utf8" } as const;
export const FileSettings = {
  read: "r",
  maximumBytes: 25165824,
  temporaryPrefix: ".titan-write-",
  privateMode: 0o600,
  abortEvent: "abort",
} as const;
export const Development = {
  SourceFile: "source.ts",
  SourceGlob: "src/**/*.{ts,tsx,mts,cts}",
  Apps: "apps",
  Packages: "packages",
  Require: "require",
  NodePrefix: "node:",
  BunPrefix: "bun:",
  BunModule: "bun",
  Workspace: "workspace",
  Scope: "@",
  DependencyCycleSeparator: " -> ",
  Specs: "openspec",
  Docs: "docs",
  CodexSkills: ".agents/skills",
  V2AcceptanceMap: "openspec/changes/pivot-to-shared-swarm-service-v2/research/acceptance-map.tsv",
  AcceptanceGlob: "openspec/changes/*/research/acceptance-map.tsv",
  PendingSuffix: "\tpending",
  ReleaseFlag: "--release",
} as const;
export const PathPart = {
  Separator: "/",
  Parent: "..",
  Current: ".",
  ParentPrefix: "../",
  Backslash: "\\",
} as const;
export const TextSymbol = { Empty: "", Dot: ".", Colon: ":", Newline: "\n", Comma: "," } as const;
export const OfflineTest = { FastVariable: "TITAN_TEST_FAST" } as const;
export const BoundaryReadLimit = {
  ManifestBytes: 524288,
  Workspaces: 256,
  Sources: 16384,
  SourceBytes: 1048576,
  TotalBytes: 67108864,
} as const;
export * from "./coverage.ts";
export * from "./dashboard.ts";
export * from "./formatting.ts";
export * from "./hooks.ts";
export * from "./schema-rules.ts";
export * from "./test-cleanup.ts";
export const IoLimit = { DataBytes: Limits.sourceBytes } as const;
export const ContainerSettings = {
  builderMode: "0",
  engines: ["docker", "podman"],
  actions: ["build", "test-db-start", "test-db-stop", "test-db-remove", "status"],
  defaultEngine: "docker",
  build: "build",
  start: "test-db-start",
  stop: "test-db-stop",
  remove: "test-db-remove",
  status: "status",
  dryRun: "--dry-run",
  postgres:
    "docker.io/library/postgres@sha256:748a18a54d3842d43bc156f0840d78029b8d349e0feca98c12b9c4ce3404a6b3",
  container: "titan-v2-review-postgres",
  volume: "titan-v2-review-postgres-data",
  label: "dev.titan.review.fixture=postgres-v2",
  labelValue: "postgres-v2",
  labelFormat: '{{index .Config.Labels "dev.titan.review.fixture"}}',
  volumeLabelFormat: '{{index .Labels "dev.titan.review.fixture"}}',
  buildArguments: [
    "build",
    "--file",
    "Dockerfile",
    "--tag",
    "localhost/titan-v2/server:review",
    ".",
  ],
  startArguments: [
    "run",
    "--detach",
    "--name",
    "titan-v2-review-postgres",
    "--label",
    "dev.titan.review.fixture=postgres-v2",
    "--cpus",
    "0.5",
    "--memory",
    "256m",
    "--pids-limit",
    "128",
    "--shm-size",
    "32m",
    "--publish",
    "127.0.0.1:65439:5432",
    "--mount",
    "type=volume,source=titan-v2-review-postgres-data,target=/var/lib/postgresql/data",
    "--env",
    "POSTGRES_USER=titan_test",
    "--env",
    "POSTGRES_DB=titan_test",
    "--env",
    "POSTGRES_HOST_AUTH_METHOD=trust",
    "--health-cmd",
    "pg_isready -U titan_test -d titan_test",
    "--health-interval",
    "1s",
    "--health-timeout",
    "2s",
    "--health-retries",
    "20",
  ],
  volumeArguments: [
    "volume",
    "create",
    "--label",
    "dev.titan.review.fixture=postgres-v2",
    "titan-v2-review-postgres-data",
  ],
  pipe: "pipe",
  timeout: 30000,
  outputBytes: 65536,
  healthFormat: "{{.State.Health.Status}}",
  healthy: "healthy",
  unhealthy: "unhealthy",
  readinessAttempts: 40,
  readinessIntervalMs: 500,
} as const;
export const ContainerWords = {
  inspect: "inspect",
  volume: "volume",
  format: "--format",
  stop: "stop",
  time: "--time",
  grace: "5",
  rm: "rm",
  ps: "ps",
  all: "--all",
  filter: "--filter",
  filterLabel: "label=",
  artifact: "dist/plugin/main.js",
  buildFiles: [
    "dist/plugin/main.js",
    "dist/plugin/documentation.json",
    "LICENSE",
    "NOTICE",
    "THIRD_PARTY_NOTICES",
  ],
} as const;
export const DocumentationSettings = {
  version: 1,
  producers: 1024,
  pathLength: 1024,
  staged: "blocked-until-complete-documentation-gate",
} as const;
export const LintPolicy = {
  File: "biome.json",
  Schema: "https://biomejs.dev/schemas/2.6.8/schema.json",
  Error: "error",
  Preset: "recommended",
  Project: "all",
  Plugins: [
    {
      path: "./tooling/biome/no-inline-strings.grit",
      includes: [
        "apps/*/src/**",
        "packages/*/src/**",
        "tooling/scripts/**",
        "!packages/constants/**",
        "!packages/messages/**",
      ],
    },
    {
      path: "./tooling/biome/no-local-types.grit",
      includes: [
        "apps/*/src/**",
        "packages/*/src/**",
        "tooling/scripts/**",
        "testing/**",
        "!packages/types/**",
      ],
    },
    {
      path: "./tooling/biome/no-string-literal-types.grit",
      includes: ["apps/*/src/**", "packages/*/src/**", "tooling/scripts/**", "testing/**"],
    },
  ],
} as const;
export const TypeScriptPolicy = {
  File: "tsconfig.json",
  PackageSource: "src/**/*",
  TestingSource: "**/*",
  TestingWorkspace: "testing",
  MaximumWorkspaces: 256,
  Target: "ESNext",
  Module: "Preserve",
  Resolution: "bundler",
  RuntimeTypes: "bun",
  Libraries: ["ESNext", "DOM", "DOM.AsyncIterable"],
  RootIncludes: ["apps/**/*", "packages/**/*", "testing/**/*", "tooling/scripts/*"],
} as const;
export const OwnedSource = {
  Roots: ["apps", "packages", "testing", "tooling/scripts"],
  Sources: "**/*.{ts,tsx}",
  Excluded: ["**/node_modules/**", "**/dist/**", "**/coverage/**"],
  MaximumSourceBytes: Limits.sourceBytes,
} as const;
export const SourceCommentLimit = { Findings: 256 } as const;
export const PromiseRule = { Object: "Promise", Methods: ["all", "allSettled"] } as const;
export const AsyncFileSystemRule = {
  Modules: ["fs", "node:fs"],
  Loaders: ["require", "import"],
  SynchronousSuffix: "Sync",
} as const;
export const FlatTestRule = { File: /\.(test|spec)\.[cm]?[jt]sx?$/ } as const;
export const TestLayout = {
  TierDirectories: ["testing/unit", "testing/integration", "testing/e2e"],
  TierPrefixes: ["testing/unit/", "testing/integration/", "testing/e2e/"],
  ProductHelpers: /^(?:apps|packages)\/[^/]+\/(?:testing|test-support|tests)\//,
} as const;
export const Text = {
  empty: "",
  colon: ":",
  hex: "hex",
  sha256: "sha256",
  separator: ",",
  digestPattern: /^[a-f0-9]{64}$/,
  keyPattern: /^[a-z][a-z0-9_-]{0,63}$/,
  kindKey: "kind",
} as const;

export const DatabaseSchema = `
CREATE TABLE IF NOT EXISTS titan_workspace (
  id uuid PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE IF NOT EXISTS titan_membership (
  workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
  identity_id uuid NOT NULL,
  role text NOT NULL CHECK (role IN ('owner','editor','reader')),
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (workspace_id, identity_id)
);
CREATE TABLE IF NOT EXISTS titan_catalog (
  workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
  id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('knowledge','skill','persona','workflow','component','script','template')),
  revision integer NOT NULL CHECK (revision > 0),
  retired boolean NOT NULL DEFAULT false,
  PRIMARY KEY (workspace_id, id)
);
ALTER TABLE titan_catalog DROP CONSTRAINT IF EXISTS titan_catalog_kind_check;
ALTER TABLE titan_catalog ADD CONSTRAINT titan_catalog_kind_check
  CHECK (kind IN ('knowledge','skill','persona','workflow','component','script','template'));
CREATE TABLE IF NOT EXISTS titan_catalog_revision (
  workspace_id uuid NOT NULL,
  entry_id uuid NOT NULL,
  revision integer NOT NULL CHECK (revision > 0),
  author_id uuid NOT NULL,
  digest text NOT NULL CHECK (digest ~ '^[a-f0-9]{64}$'),
  content jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (workspace_id, entry_id, revision),
  FOREIGN KEY (workspace_id, entry_id) REFERENCES titan_catalog(workspace_id,id)
);
CREATE TABLE IF NOT EXISTS titan_request (
  workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
  identity_id uuid NOT NULL,
  request_key text NOT NULL,
  digest text NOT NULL,
  response jsonb NOT NULL,
  PRIMARY KEY (workspace_id,identity_id,request_key)
);
CREATE TABLE IF NOT EXISTS titan_event (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
  identity_id uuid NOT NULL,
  action text NOT NULL,
  entry_id uuid NOT NULL,
  revision integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS titan_telemetry (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workspace_id uuid NOT NULL REFERENCES titan_workspace(id),
  signal text NOT NULL CHECK (signal IN ('trace','metric','log')),
  payload jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS titan_event_workspace_sequence ON titan_event(workspace_id,sequence);
CREATE OR REPLACE FUNCTION titan_can_read(space uuid,item uuid,version integer,actor uuid)
RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM titan_catalog_revision first_version
    JOIN titan_catalog_revision selected ON selected.workspace_id=first_version.workspace_id
      AND selected.entry_id=first_version.entry_id AND selected.revision=version
    JOIN titan_catalog c ON c.workspace_id=first_version.workspace_id AND c.id=first_version.entry_id
    JOIN titan_catalog_revision current_version ON current_version.workspace_id=c.workspace_id
      AND current_version.entry_id=c.id AND current_version.revision=c.revision
    WHERE first_version.workspace_id=space AND first_version.entry_id=item AND first_version.revision=1
      AND (first_version.author_id=actor OR (
        COALESCE(selected.content#>'{access,readers}','[]'::jsonb) ? actor::text
        AND COALESCE(current_version.content#>'{access,readers}','[]'::jsonb) ? actor::text
      ))
  )
$$;

`;

export const DatabaseExpandOnly: readonly number[] = [];

export const DatabaseChanges = [
  DatabaseSchema,
  SettingsSql.schema,
  RunSql.schema,
  AdmissionSql.schema,
  PeopleSql.schema,
  AuthSql.schema,
  ItemAccessSql.schema,
  "CREATE INDEX titan_telemetry_workspace_sequence ON titan_telemetry(workspace_id,sequence)",
  ProjectSql.schema + ProjectSql.legacy,
  ArtifactIndexSql.schema,
  ArtifactRootSql.schema,
  CampaignSql.schema + SpecSql.schema + SpaceSql.schema,
  IngestionSql.schema + CalibrationSql.schema + SteeringSql.schema,
  AutomationSql.schema,
  ArtifactTransferSql.schema + DemandSql.schema,
  ExtensionSql.schema + FederationSql.schema,
  UpgradeSql.schema,
  ScriptExecutionSql.schema,
  ComponentRuntimeSql.schema,
  ExecutorSql.schema,
  ReliabilitySql.schema,
  OrgSql.schema + AdapterSql.schema,
  PlatformSql.schema,
  VerificationSql.schema,
] as const;

export const TelemetrySettings = {
  scope: "titan.operations",
  counter: "titan.operation.count",
  trace: "trace",
  metric: "metric",
  log: "log",
  batch: 32,
  queue: 256,
  intervalMs: 1000,
  timeoutMs: 3000,
  cardinality: 256,
  insert: "INSERT INTO titan_telemetry(workspace_id,signal,payload) VALUES ($1,$2,$3::jsonb)",
} as const;

export const CatalogSql = {
  migrationSchema: `CREATE TABLE IF NOT EXISTS titan_schema_migration (
    version integer PRIMARY KEY CHECK (version > 0),
    digest text NOT NULL CHECK (digest ~ '^[a-f0-9]{64}$'),
    applied_at timestamptz NOT NULL DEFAULT now()
  )`,
  migrationRead: "SELECT version,digest FROM titan_schema_migration ORDER BY version LIMIT $1",
  migrationSave: "INSERT INTO titan_schema_migration(version,digest) VALUES ($1,$2)",
  migrationReaderColumn:
    "ALTER TABLE titan_schema_migration ADD COLUMN IF NOT EXISTS reader_min integer CHECK (reader_min >= 0)",
  migrationReaderSave: "UPDATE titan_schema_migration SET reader_min=$2 WHERE version=$1",
  migrationNewer:
    "SELECT version,reader_min FROM titan_schema_migration WHERE version > $1 ORDER BY version",
  migrationTimeouts: "SET LOCAL lock_timeout = '5s'; SET LOCAL statement_timeout = '30s'",
  migrationLock: "SELECT pg_advisory_xact_lock(hashtextextended('titan-schema-v2', 0))",
  workspaceCreate:
    "INSERT INTO titan_workspace(id,name) VALUES ($1,$2) ON CONFLICT DO NOTHING RETURNING id",
  ownerCreate: "INSERT INTO titan_membership(workspace_id,identity_id,role) VALUES ($1,$2,'owner')",
  membership: `SELECT role FROM titan_membership
    WHERE workspace_id=$1 AND identity_id=$2 AND active=true FOR SHARE`,
  requestLock: `SELECT pg_advisory_xact_lock(hashtextextended($1,0))`,
  requestRead: `SELECT digest,response FROM titan_request
    WHERE workspace_id=$1 AND identity_id=$2 AND request_key=$3`,
  requestSave: `INSERT INTO titan_request(workspace_id,identity_id,request_key,digest,response)
    VALUES ($1,$2,$3,$4,$5::jsonb)`,
  create: `INSERT INTO titan_catalog(workspace_id,id,kind,revision) VALUES ($1,$2,$3,1)`,
  duplicate: `SELECT c.id FROM titan_catalog c
    JOIN titan_catalog_revision r ON r.workspace_id=c.workspace_id AND r.entry_id=c.id AND r.revision=c.revision
    JOIN titan_catalog_revision first_version ON first_version.workspace_id=c.workspace_id
      AND first_version.entry_id=c.id AND first_version.revision=1
    WHERE c.workspace_id=$1 AND first_version.author_id=$2 AND r.digest=$3 AND NOT c.retired
    AND titan_can_read_context(c.workspace_id,c.id,r.revision,$2::uuid,$4::uuid)
    ORDER BY c.id LIMIT 1 FOR SHARE OF c`,
  current: `SELECT kind,revision,retired FROM titan_catalog
    WHERE workspace_id=$1 AND id=$2 FOR UPDATE`,
  advance: `UPDATE titan_catalog SET revision=$3,retired=$4 WHERE workspace_id=$1 AND id=$2`,
  revision: `INSERT INTO titan_catalog_revision
    (workspace_id,entry_id,revision,author_id,digest,content) VALUES ($1,$2,$3,$4,$5,$6::jsonb)`,
  event: `INSERT INTO titan_event(workspace_id,identity_id,action,entry_id,revision)
    VALUES ($1,$2,$3,$4,$5)`,
  read: `SELECT jsonb_build_object('id',c.id,'workspaceId',c.workspace_id,
    'revision',r.revision,'authorId',r.author_id,'digest',r.digest,
    'state',CASE WHEN c.retired THEN 'retired' ELSE 'draft' END,'content',r.content) AS record
    FROM titan_catalog c JOIN titan_catalog_revision r
    ON r.workspace_id=c.workspace_id AND r.entry_id=c.id AND r.revision=COALESCE($3,c.revision)
    WHERE c.workspace_id=$1 AND c.id=$2 AND (NOT c.retired OR $3 IS NOT NULL)
    AND titan_can_read_context(c.workspace_id,c.id,r.revision,$4::uuid,$5::uuid) FOR SHARE OF c`,
  list: `SELECT jsonb_build_object('id',c.id,'workspaceId',c.workspace_id,
    'revision',r.revision,'authorId',r.author_id,'digest',r.digest,
    'state','draft','content',r.content) AS record
    FROM titan_catalog c JOIN titan_catalog_revision r
    ON r.workspace_id=c.workspace_id AND r.entry_id=c.id AND r.revision=c.revision
    WHERE c.workspace_id=$1 AND NOT c.retired AND ($2::text IS NULL OR c.kind=$2)
    AND ($3::uuid IS NULL OR c.id>$3)
    AND titan_can_read_context(c.workspace_id,c.id,r.revision,$4::uuid,$9::uuid)
    AND ($5::text IS NULL OR strpos(lower(r.content->>'title'),lower($5))>0)
    AND ($7::text IS NULL OR (c.kind='knowledge' AND r.content->>'scope'=$7))
    AND ($8::uuid IS NULL OR COALESCE(r.content#>>'{access,projectId}',r.content->>'projectId')=$8::text)
    ORDER BY c.id LIMIT $6`,
  dependency: `SELECT c.kind FROM titan_catalog c JOIN titan_catalog_revision r
    ON r.workspace_id=c.workspace_id AND r.entry_id=c.id AND r.revision=$3
    WHERE c.workspace_id=$1 AND c.id=$2 AND NOT c.retired
    AND titan_can_read_context(c.workspace_id,c.id,r.revision,$4::uuid,$5::uuid) FOR SHARE OF c`,
} as const;

export * from "./boundaries.ts";
export * from "./catalog-access.ts";
export * from "./catalog-decisions.ts";
export * from "./delivery.ts";
export * from "./document-checks.ts";
export * from "./document-links.ts";
export * from "./documentation.ts";
export * from "./events.ts";
export * from "./harness.ts";
export * from "./lifecycle.ts";
export * from "./mcp-clients.ts";
export * from "./offline-selection.ts";
export * from "./package-output.ts";
export * from "./people.ts";
export * from "./readme.ts";
export * from "./release.ts";
export * from "./sdk.ts";
export * from "./settings.ts";
export * from "./spelling.ts";
export * from "./unused.ts";

export const ApiContract = {
  version: "1",
  prefix: "/api/v1/",
  header: "x-titan-api-version",
  pattern: /^\/api\/v([^/]+)\//,
  legacySuffix: ".legacy",
} as const;

export * from "./adapter-kits.ts";
export * from "./adapters.ts";
export * from "./admission.ts";
export * from "./artifact-index.ts";
export * from "./artifact-roots.ts";
export * from "./artifact-transfers.ts";
export * from "./artifacts.ts";
export * from "./auth.ts";
export * from "./authoring.ts";
export * from "./automations.ts";
export * from "./calibration.ts";
export * from "./campaigns.ts";
export * from "./component-runtime.ts";
export * from "./components.ts";
export * from "./demands.ts";
export * from "./executors.ts";
export * from "./extensions.ts";
export * from "./federation.ts";
export * from "./ingestion.ts";
export * from "./lease-proof.ts";
export * from "./licenses.ts";
export * from "./locales.ts";
export * from "./mutation.ts";
export * from "./organizations.ts";
export * from "./platform.ts";
export * from "./projects.ts";
export * from "./qa.ts";
export * from "./quality.ts";
export * from "./reliability.ts";
export * from "./runs.ts";
export * from "./scripts.ts";
export * from "./spaces.ts";
export * from "./specs.ts";
export * from "./steering.ts";
export * from "./stream-probe.ts";
export * from "./support.ts";
export * from "./upgrades.ts";
export * from "./verification.ts";
