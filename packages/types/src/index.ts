import type { ExportResult } from "@opentelemetry/core";
import {
  BoundaryReadLimit,
  ContainerSettings,
  DocumentationFormat,
  type ErrorCode,
  Limits,
  LintPolicy,
  SdkSettings,
  ServerSettings,
  Text,
  TypeScriptPolicy,
} from "@titan/constants";
import type { SQL, TransactionSQL } from "bun";
import { z } from "zod";
import { type Identity, IdentitySchema } from "./catalog.ts";

export const DatabaseTableRowsSchema = z.array(z.strictObject({ table_name: z.string() }));
export const DatabaseIndexRowsSchema = z.array(z.strictObject({ indexdef: z.string() }));
export const DatabaseActivityRowsSchema = z.array(
  z.strictObject({ wait_event_type: z.string().nullable() }),
);
export const DatabaseProcessRowsSchema = z.array(z.strictObject({ pid: z.int().positive() }));
export const DatabaseWaitRowsSchema = z.array(z.strictObject({ blocked: z.boolean() }));
export const DatabaseTimeoutRowsSchema = z.array(
  z.strictObject({ lock_timeout: z.string(), statement_timeout: z.string() }),
);
export const DatabaseMigrationRowsSchema = z.array(
  z.strictObject({ version: z.int().positive(), digest: z.string().regex(Text.digestPattern) }),
);
export const DatabaseReaderRowsSchema = z.array(
  z.strictObject({ version: z.int().positive(), reader_min: z.int().nonnegative().nullable() }),
);
export type CancellableQuery<T> = PromiseLike<T> & { cancel(): void };
export type Database = SQL;
export type Transaction = TransactionSQL;
export type CatalogErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export type OperationHandler = {
  name: string;
  toolName: string;
  description: string;
  input: z.ZodObject;
  output: z.ZodObject;
  execute: (identity: Identity, input: unknown) => Promise<unknown>;
};
export type OperationDefinition = OperationHandler & {
  authorize: (identity: Identity) => Promise<void>;
  admit: (identity: Identity) => Promise<void>;
};
export type OperationResult = Record<string, unknown>;

export type { Attributes } from "@opentelemetry/api";
export type { ExportResult } from "@opentelemetry/core";
export type { LogRecordExporter, ReadableLogRecord } from "@opentelemetry/sdk-logs";
export type { MetricData, PushMetricExporter, ResourceMetrics } from "@opentelemetry/sdk-metrics";
export type { ReadableSpan, SpanExporter } from "@opentelemetry/sdk-trace";
export const TelemetryWorkspaceSchema = z.uuid();
export type ExportCallback = (result: ExportResult) => void;

export const LocalConfigurationSchema = IdentitySchema.extend({
  databaseUrl: z
    .url()
    .refine(
      (value) =>
        URL.canParse(value) && ServerSettings.postgresProtocols.has(new URL(value).protocol),
    ),
  workspaceName: z.string().trim().min(1).max(Limits.title),
  host: z.literal(ServerSettings.host),
  port: z.coerce.number().int().positive().max(65535),
  connections: z.coerce.number().int().positive().max(16),
});

export type LocalConfiguration = z.infer<typeof LocalConfigurationSchema>;
export const ContainerConfigurationSchema = LocalConfigurationSchema.omit({ host: true }).extend({
  host: z.literal(ServerSettings.containerHost),
  origin: z.url().refine((value) => {
    if (!URL.canParse(value)) return false;
    const url = new URL(value);
    return (
      url.protocol === SdkSettings.localProtocol &&
      ServerSettings.localHosts.has(url.hostname) &&
      url.username === Text.empty &&
      url.password === Text.empty &&
      url.pathname === SdkSettings.rootPath &&
      url.search === Text.empty &&
      url.hash === Text.empty
    );
  }),
});
export const RuntimeConfigurationSchema = z.union([
  LocalConfigurationSchema,
  ContainerConfigurationSchema,
]);
export type RuntimeConfiguration = z.infer<typeof RuntimeConfigurationSchema>;
export const ServerBindingSchema = z
  .strictObject({
    host: z.enum([ServerSettings.host, ServerSettings.containerHost]).default(ServerSettings.host),
    origin: ContainerConfigurationSchema.shape.origin.nullable().default(null),
  })
  .refine((value) => value.host !== ServerSettings.containerHost || value.origin !== null);
export type ServerBinding = z.input<typeof ServerBindingSchema>;
export const ContainerEngineSchema = z.enum(ContainerSettings.engines);
export const ContainerActionSchema = z.enum(ContainerSettings.actions);
export * from "./contracts/hooks.ts";
export * from "./hooks.ts";
export * from "./test-cleanup.ts";
export const InventoryReadLimitsSchema = z.strictObject({
  manifest_bytes: z
    .int()
    .positive()
    .max(BoundaryReadLimit.ManifestBytes)
    .default(BoundaryReadLimit.ManifestBytes),
  total_bytes: z
    .int()
    .positive()
    .max(BoundaryReadLimit.TotalBytes)
    .default(BoundaryReadLimit.TotalBytes),
  max_workspaces: z
    .int()
    .positive()
    .max(BoundaryReadLimit.Workspaces)
    .default(BoundaryReadLimit.Workspaces),
  max_patterns: z
    .int()
    .positive()
    .max(BoundaryReadLimit.Workspaces)
    .default(BoundaryReadLimit.Workspaces),
});
export type InventoryReadLimitsInput = z.input<typeof InventoryReadLimitsSchema>;
export type ContainerEngine = z.infer<typeof ContainerEngineSchema>;
export type ContainerAction = z.infer<typeof ContainerActionSchema>;

export const SourceCommentLimitsSchema = z.strictObject({
  max_files: z.int().positive().max(20000).default(20000),
  total_bytes: z.int().positive().max(67108864).default(67108864),
  max_findings: z.int().positive().max(256).default(256),
});
export type SourceCommentLimits = z.infer<typeof SourceCommentLimitsSchema>;
export const FlatTestReadLimitsSchema = SourceCommentLimitsSchema.pick({
  max_files: true,
  total_bytes: true,
});
export type FlatTestReadLimits = z.infer<typeof FlatTestReadLimitsSchema>;

export * from "./documentation.ts";

function exactStrings(expected: readonly string[]) {
  return z
    .array(z.string())
    .length(expected.length)
    .refine((values) => values.every((value, index) => value === expected[index]));
}

export * from "./coverage.ts";
export * from "./schema-verification.ts";
export const DocumentationFormatSchema = z.strictObject({
  lineWidth: z.literal(DocumentationFormat.LineWidth),
  newLineKind: z.literal(DocumentationFormat.Newline),
  markdown: z.strictObject({
    textWrap: z.literal(DocumentationFormat.TextWrap),
    "codeBlock.skipFormat": z.literal(true),
  }),
  dockerfile: z.strictObject({
    associations: exactStrings(DocumentationFormat.ContainerAssociations),
  }),
  includes: exactStrings(DocumentationFormat.Includes),
  excludes: exactStrings(DocumentationFormat.Excludes),
  plugins: exactStrings(DocumentationFormat.Plugins),
});

export const RootTypeScriptPolicySchema = z.strictObject({
  compilerOptions: z.strictObject({
    target: z.literal(TypeScriptPolicy.Target),
    module: z.literal(TypeScriptPolicy.Module),
    moduleResolution: z.literal(TypeScriptPolicy.Resolution),
    lib: exactStrings(TypeScriptPolicy.Libraries),
    types: z.tuple([z.literal(TypeScriptPolicy.RuntimeTypes)]),
    strict: z.literal(true),
    noUncheckedIndexedAccess: z.literal(true),
    exactOptionalPropertyTypes: z.literal(true),
    verbatimModuleSyntax: z.literal(true),
    allowImportingTsExtensions: z.literal(true),
    noEmit: z.literal(true),
    skipLibCheck: z.boolean(),
  }),
  include: exactStrings(TypeScriptPolicy.RootIncludes),
});

export const PackageTypeScriptPolicySchema = z.strictObject({
  extends: z.string().min(1),
  include: z.tuple([z.string().min(1)]),
});
export const TypeScriptWorkspacePolicySchema = z.object({
  workspaces: z.object({
    packages: z.array(z.string().min(1)).min(1).max(TypeScriptPolicy.MaximumWorkspaces),
  }),
});

function lintPluginSchema(plugin: (typeof LintPolicy.Plugins)[number]) {
  return z.strictObject({
    path: z.literal(plugin.path),
    includes: exactStrings(plugin.includes),
  });
}

export const LintPolicySchema = z.object({
  $schema: z.literal(LintPolicy.Schema),
  linter: z.strictObject({
    enabled: z.literal(true),
    rules: z.strictObject({
      nursery: z.strictObject({ noFloatingPromises: z.literal(LintPolicy.Error) }),
      preset: z.literal(LintPolicy.Preset),
      suspicious: z.strictObject({ noImportCycles: z.literal(LintPolicy.Error) }),
    }),
    domains: z.strictObject({ project: z.literal(LintPolicy.Project) }),
  }),
  plugins: z.tuple([
    lintPluginSchema(LintPolicy.Plugins[0]),
    lintPluginSchema(LintPolicy.Plugins[1]),
    lintPluginSchema(LintPolicy.Plugins[2]),
  ]),
});

export * from "./adapter-kits.ts";
export * from "./adapters.ts";
export * from "./admission.ts";
export * from "./artifact-index.ts";
export * from "./artifact-operations.ts";
export * from "./artifact-storage.ts";
export * from "./artifact-transfers.ts";
export * from "./auth.ts";
export * from "./authoring.ts";
export * from "./automations.ts";
export * from "./boundaries.ts";
export * from "./calibration.ts";
export * from "./campaigns.ts";
export * from "./catalog.ts";
export * from "./catalog-decisions.ts";
export * from "./component-runtime.ts";
export * from "./components.ts";
export * from "./contracts/document-links.ts";
export * from "./dashboard.ts";
export * from "./delivery.ts";
export * from "./demands.ts";
export * from "./discovery.ts";
export * from "./document-checks.ts";
export * from "./document-links.ts";
export * from "./events.ts";
export * from "./executors.ts";
export * from "./extensions.ts";
export * from "./federation.ts";
export * from "./harness.ts";
export * from "./ingestion.ts";
export * from "./lease.ts";
export * from "./licenses.ts";
export * from "./lifecycle.ts";
export * from "./mcp-client-model.ts";
export * from "./mcp-clients.ts";
export * from "./offline-selection.ts";
export * from "./operations.ts";
export * from "./organizations.ts";
export * from "./package-output.ts";
export * from "./people.ts";
export * from "./platform.ts";
export * from "./portable-documentation.ts";
export * from "./projects.ts";
export * from "./quality.ts";
export * from "./release.ts";
export * from "./reliability.ts";
export * from "./runs.ts";
export * from "./scripts.ts";
export * from "./sdk.ts";
export * from "./settings.ts";
export * from "./spaces.ts";
export * from "./specs.ts";
export * from "./spelling.ts";
export * from "./steering.ts";
export * from "./support.ts";
export * from "./unused.ts";
export * from "./upgrades.ts";
export * from "./verification.ts";

export const MergedCoverageSchema = z.object({
  lines: z.map(z.string(), z.number()),
  functions: z.map(z.string(), z.number()),
});
export type MergedCoverage = z.infer<typeof MergedCoverageSchema>;

export const WeightsSchema = z.record(z.string(), z.number());
