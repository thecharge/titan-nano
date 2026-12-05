export const DashboardMutations = [
  {
    id: "raw-html",
    search: 'if (node.type === "text" || node.type === "html") return escapeDashboard(node.value);',
    replacement: 'if (node.type === "text" || node.type === "html") return node.value;',
  },
  {
    id: "active-link",
    search: "return safeLink(node.url)",
    replacement: "return true",
  },
  { id: "remote-image", search: "/^\\/dashboard-images\\/[a-z0-9-]+\\.png$/", replacement: "/.*/" },
  {
    id: "unescaped-code",
    search: "if (!highlighter.getLanguage(name)) return escapeDashboard(value);",
    replacement: "if (!highlighter.getLanguage(name)) return value;",
  },
  { id: "drop-edges", search: "...nodes, ...edges", replacement: "...nodes" },
  { id: "drop-bold", search: 'strong: "strong"', replacement: 'strong: "span"' },
  {
    id: "no-highlighting",
    search: "return highlighter.highlight(value, { language: name, ignoreIllegals: true }).value;",
    replacement: "return escapeDashboard(value);",
  },
  {
    id: "hide-execution-boundary",
    search: "Titan does not execute scripts on this host.",
    replacement: "Titan executes scripts on this host.",
  },
] as const;
export const MutationSettings = {
  source: "packages/messages/src/markdown.ts",
  test: "testing/unit/dashboard/rendering.test.ts",
  temporary: "titan-mutation-",
  result: ".titan-delivery/documentation-stage/dashboard-mutation.json",
  report: ".titan-delivery/documentation-stage/dashboard-mutation.md",
  filter: /packages\/messages\/src\/markdown\.ts$/,
  loader: "ts",
  target: "bun",
  testCommand: "test",
  filename: "renderer.test.js",
  stderr: "pipe",
  stdout: "ignore",
  timeout: 10000,
  parallelTargets: 2,
  limit: 1048576,
  maximumMutants: 256,
  pathLength: 1024,
  kill: "SIGKILL",
  sha256: "sha256",
  hex: "hex",
  pass: "pass",
  killed: "killed",
  survived: "survived",
  baseline: "baseline",
  resultPattern: /\n\s+([1-9][0-9]*) fail\n/,
  incompletePattern: /\btimed out\b/i,
  assertionPattern:
    /^error: (?:expect\([^\n]*|\s*\n\s*Expected promise that (?:rejects|resolves))/gm,
  errorPattern: /Unhandled error between tests|\n\s+[1-9][0-9]* errors?\n/,
  ran: "Ran ",
} as const;
export const MutationGroup = {
  base: "base",
  access: "request-access",
  parallel: "parallel-work",
  documentation: "documentation-package",
  writers: "item-writers",
  telemetry: "telemetry-index",
} as const;
export const TelemetryIndexMutationTargets = [
  {
    source: "packages/constants/src/index.ts",
    test: "testing/integration/catalog/telemetry-index.test.ts",
    filter: /packages\/constants\/src\/index\.ts$/,
    result: ".titan-delivery/documentation-stage/telemetry-index-mutation.json",
    report: ".titan-delivery/documentation-stage/telemetry-index-mutation.md",
    mutants: [
      {
        id: "omit-workspace-telemetry-index",
        search:
          "CREATE INDEX titan_telemetry_workspace_sequence ON titan_telemetry(workspace_id,sequence)",
        replacement: "SELECT 1",
      },
      {
        id: "put-telemetry-workspace-last",
        search:
          "CREATE INDEX titan_telemetry_workspace_sequence ON titan_telemetry(workspace_id,sequence)",
        replacement:
          "CREATE INDEX titan_telemetry_workspace_sequence ON titan_telemetry(sequence,workspace_id)",
      },
    ],
  },
] as const;
export const WriterMutationTargets = [
  {
    source: "packages/catalog/src/index.ts",
    test: "testing/integration/catalog/item-writers.test.ts",
    filter: /packages\/catalog\/src\/index\.ts$/,
    result: ".titan-delivery/documentation-stage/writer-replay-mutation.json",
    report: ".titan-delivery/documentation-stage/writer-replay-mutation.md",
    mutants: [
      {
        id: "replay-a-revoked-writer-request",
        search: "await lockWritable(transaction, identity, previous.response.id);",
        replacement: "undefined;",
      },
    ],
  },
  {
    source: "packages/catalog/src/validation.ts",
    test: "testing/integration/catalog/item-writers.test.ts",
    filter: /packages\/catalog\/src\/validation\.ts$/,
    result: ".titan-delivery/documentation-stage/writer-sharing-mutation.json",
    report: ".titan-delivery/documentation-stage/writer-sharing-mutation.md",
    mutants: [
      {
        id: "let-writers-change-sharing",
        search: "identity.identityId === ownerId || sharing(content) === sharing(current)",
        replacement: "true",
      },
      {
        id: "let-writers-change-knowledge-owner",
        search: "if (content.ownerId !== ownerId)",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/constants/src/catalog-access.ts",
    test: "testing/integration/catalog/item-writers.test.ts",
    filter: /packages\/constants\/src\/catalog-access\.ts$/,
    result: ".titan-delivery/documentation-stage/writer-grant-mutation.json",
    report: ".titan-delivery/documentation-stage/writer-grant-mutation.md",
    mutants: [
      {
        id: "ignore-current-writer-revocation",
        search:
          "first_version.author_id=$3::uuid\n      OR COALESCE(current_version.content#>'{access,writers}','[]'::jsonb) ? $3::text",
        replacement: "$3::uuid IS NOT NULL",
      },
    ],
  },
  {
    source: "packages/constants/src/index.ts",
    test: "testing/integration/catalog/item-writers.test.ts",
    filter: /packages\/constants\/src\/index\.ts$/,
    result: ".titan-delivery/documentation-stage/writer-lock-mutation.json",
    report: ".titan-delivery/documentation-stage/writer-lock-mutation.md",
    mutants: [
      {
        id: "skip-current-item-lock",
        search: "WHERE workspace_id=$1 AND id=$2 FOR UPDATE",
        replacement: "WHERE workspace_id=$1 AND id=$2",
      },
    ],
  },
] as const;
export const DocumentationPackageMutations = [
  {
    id: "ignore-guide-input-hash",
    search: "hash(source) !== receipt.inputSha256",
    replacement: "false",
  },
  {
    id: "ignore-guide-output-hash",
    search: "hash(output) !== receipt.outputSha256",
    replacement: "false",
  },
  {
    id: "ignore-guide-image-hash",
    search: "checked.receipt.images[key] !== hash(image)",
    replacement: "false",
  },
  {
    id: "drop-registered-guides",
    search: "for (const entry of manifest.producers)",
    replacement: "for (const entry of manifest.producers.slice(0, 1))",
  },
  { id: "ignore-documentation-size", search: "if (amount > remaining)", replacement: "if (false)" },
] as const;
export const DocumentationImageMutations = [
  {
    id: "wrong-sign-in-image-guide",
    search: '"dashboard-access-1440.png": "account-sign-in"',
    replacement: '"dashboard-access-1440.png": "dashboard-catalog"',
  },
  {
    id: "wrong-private-image-guide",
    search: '"private-catalog.png": "private-catalog-items"',
    replacement: '"private-catalog.png": "dashboard-catalog"',
  },
] as const;
export const DocumentationMutationTargets = [
  {
    source: "tooling/scripts/portable-documentation.ts",
    test: "testing/unit/policy/documentation-package.test.ts",
    filter: /tooling\/scripts\/portable-documentation\.ts$/,
    result: ".titan-delivery/documentation-stage/documentation-package-mutation.json",
    report: ".titan-delivery/documentation-stage/documentation-package-mutation.md",
    mutants: DocumentationPackageMutations,
  },
  {
    source: "packages/constants/src/dashboard.ts",
    test: "testing/integration/server/source-documentation.test.ts",
    filter: /packages\/constants\/src\/dashboard\.ts$/,
    result: ".titan-delivery/documentation-stage/documentation-images-mutation.json",
    report: ".titan-delivery/documentation-stage/documentation-images-mutation.md",
    mutants: DocumentationImageMutations,
  },
] as const;
export const ParallelMutations = [
  {
    id: "start-every-item",
    search: "Math.min(concurrency, items.length)",
    replacement: "items.length",
  },
  {
    id: "skip-active-work-drain",
    search: "for (const worker of workers) await worker;",
    replacement: "for (const worker of workers) void worker;",
  },
  {
    id: "replace-first-work-failure",
    search: "if (!failed) failure = error;",
    replacement: "failure = error;",
  },
  {
    id: "lose-empty-work-failure",
    search: "if (failed) throw failure;",
    replacement: "if (failure) throw failure;",
  },
  {
    id: "admit-work-after-failure",
    search: "while (!failed)",
    replacement: "while (true)",
  },
  {
    id: "follow-changed-input-list",
    search: "const items = values.slice();",
    replacement: "const items = values;",
  },
] as const;
export const ParallelMutationTargets = [
  {
    source: "packages/streams/src/parallel.ts",
    test: "testing/unit/streams/parallel.test.ts",
    filter: /packages\/streams\/src\/parallel\.ts$/,
    result: ".titan-delivery/documentation-stage/parallel-mutation.json",
    report: ".titan-delivery/documentation-stage/parallel-mutation.md",
    mutants: ParallelMutations,
  },
] as const;
export const RequestVersionMutations = [
  { id: "ignore-request-access-version", search: "COALESCE(a.revision,0)=$3", replacement: "true" },
  {
    id: "ignore-current-account-link",
    search: "AND b.subject=$6 AND b.active",
    replacement: "AND b.subject=$6",
  },
] as const;
export const RequestLockMutations = [
  {
    id: "allow-access-change-during-write",
    search: "transaction.unsafe(AuthSql.readLock, [identity.workspaceId])",
    replacement: 'transaction.unsafe("SELECT 1", [])',
  },
] as const;
export const RequestAccessMutationTargets = [
  {
    source: "packages/constants/src/auth.ts",
    test: "testing/integration/server/access-races.test.ts",
    filter: /packages\/constants\/src\/auth\.ts$/,
    result: ".titan-delivery/documentation-stage/request-version-mutation.json",
    report: ".titan-delivery/documentation-stage/request-version-mutation.md",
    mutants: RequestVersionMutations,
  },
  {
    source: "packages/catalog/src/access.ts",
    test: "testing/integration/server/access-races.test.ts",
    filter: /packages\/catalog\/src\/access\.ts$/,
    result: ".titan-delivery/documentation-stage/request-lock-mutation.json",
    report: ".titan-delivery/documentation-stage/request-lock-mutation.md",
    mutants: RequestLockMutations,
  },
] as const;

export const RunMutations = [
  {
    id: "remove-final-byte-bound",
    search: "? 0 : RunLimits.finalBytes",
    replacement: "? 0 : Number.MAX_SAFE_INTEGER",
  },
  {
    id: "forget-final-byte-reservation",
    search: "? 0 : RunLimits.finalBytes",
    replacement: "? 0 : 0",
  },
  {
    id: "forget-final-history-reservation",
    search: "record.history.length >= RunLimits.events",
    replacement: "false",
  },
  {
    id: "admit-removed-run-inputs",
    search: "record.state === CatalogState.retired",
    replacement: "false",
  },
  {
    id: "ignore-claim-token",
    search: "token: step.token ?? TextSymbol.Empty",
    replacement: "token: request.token",
  },
  {
    id: "ignore-harness-session",
    search: "session: step.sessionId ?? TextSymbol.Empty",
    replacement: "session: request.sessionId",
  },
  {
    id: "ignore-run-revision",
    search: "record.revision !== request.expectedRevision",
    replacement: "false",
  },
  {
    id: "ignore-current-input-grants",
    search: "for (const input of [record.workflow, ...record.inputs])",
    replacement: "for (const input of [])",
  },
  {
    id: "ignore-failed-task",
    search: "record.steps.some((step) => step.state === StepState.failed)",
    replacement: "false",
  },
] as const;
export const StreamMutations = [
  {
    id: "repeat-delivered-event",
    search: "BigInt(event.sequence) <= cursor",
    replacement: "false",
  },
  {
    id: "retry-denied-stream",
    search: "error.code === ErrorCode.unavailable",
    replacement: "true",
  },
  {
    id: "hide-retry-exhaustion",
    search: "attempt === configuration.maxAttempts",
    replacement: "false",
  },
  {
    id: "forget-stream-cursor",
    search: "open({ ...parameters, after }, active)",
    replacement: "open({ ...parameters, after: parameters.after }, active)",
  },
] as const;
export const TemplateMutations = [
  {
    id: "ignore-template-field-errors",
    search: "missing.length + unknown.length + invalid.length === 0",
    replacement: "true",
  },
  {
    id: "ignore-template-field-types",
    search: "typeof request.values[field.key] !== field.type",
    replacement: "false",
  },
  {
    id: "forget-template-output-size",
    search: "bytes += Buffer.byteLength(piece)",
    replacement: "bytes = 0",
  },
  {
    id: "skip-template-value-escaping",
    search: "escapedValue(String(values[match[1] ?? Authoring.empty]), template.format)",
    replacement: "String(values[match[1] ?? Authoring.empty])",
  },
] as const;
export const MigrationMutations = [
  {
    id: "hide-future-database-change",
    search: "changes.length + 1",
    replacement: "changes.length",
  },
  {
    id: "ignore-database-change-checksum",
    search: "row.digest !== digest(changes[index])",
    replacement: "false",
  },
  {
    id: "ignore-database-change-order",
    search: "row.version !== index + 1",
    replacement: "false",
  },
  {
    id: "ignore-unknown-database-change",
    search: "saved.length > changes.length",
    replacement: "false",
  },
] as const;
export const SdkCloseMutations = [
  {
    id: "wait-before-aborting-stream",
    search: "controller.abort();\n    reader.releaseLock();",
    replacement: "await reader.cancel();\n    controller.abort();\n    reader.releaseLock();",
  },
  {
    id: "keep-closed-stream-reader-locked",
    search: "reader.releaseLock();",
    replacement: "undefined;",
  },
] as const;
export const PipelineMutations = [
  {
    id: "validate-before-access",
    search:
      "await operation.authorize(identity);\n    await operation.admit(identity);\n    const parsed = operation.input.parse(input);",
    replacement:
      "const parsed = operation.input.parse(input);\n    await operation.authorize(identity);\n    await operation.admit(identity);",
  },
  {
    id: "skip-current-role-check",
    search: "await checkOperationAccess(catalog, identity, operation.name);",
    replacement: "undefined;",
  },
] as const;
export const StreamAccessMutations = [
  {
    id: "parse-stream-before-access",
    search: "await invoke(operation, identity, requestInput, telemetry);",
    replacement:
      "operation.input.parse(requestInput);\n    await invoke(operation, identity, requestInput, telemetry);",
  },
] as const;
export const AdmissionDispatchMutations = [
  {
    id: "skip-request-admission",
    search: "await operation.admit(identity);",
    replacement: "undefined;",
  },
  {
    id: "charge-health-diagnostics",
    search:
      "if (operation.name !== OperationName.about) await catalog.admission.consume(identity);",
    replacement: "await catalog.admission.consume(identity);",
  },
] as const;
export const AdmissionStoreMutations = [
  { id: "admit-over-limit", search: "if (window) return;", replacement: "if (!window) return;" },
] as const;
export const DiscoveryAccessMutations = [
  {
    id: "parse-discovery-before-access",
    search: "Object.fromEntries(new URL(request.url).searchParams),",
    replacement:
      "DiscoveryQuerySchema.parse(Object.fromEntries(new URL(request.url).searchParams)),",
  },
] as const;
export const PeopleMutations = [
  {
    id: "ignore-member-version",
    search: "if ((current?.revision ?? 0) !== request.expectedRevision)",
    replacement: "if (false)",
  },
  {
    id: "ignore-account-reservation",
    search: "if (saved.length !== 1)",
    replacement: "if (false)",
  },
] as const;
export const AccountTokenMutations = [
  {
    id: "ignore-token-issuer",
    search: "issuer: policy.issuer,",
    replacement: "issuer: undefined,",
  },
  {
    id: "ignore-token-audience",
    search: "audience: policy.audience,",
    replacement: "audience: undefined,",
  },
] as const;
export const OwnerAccessMutations = [
  { id: "remove-proven-owner-check", search: "if (!reachable.length)", replacement: "if (false)" },
  {
    id: "remove-local-owner-check",
    search:
      "if (rows[0]?.role !== AccessRole.owner)\n    throw new CatalogError(ErrorCode.conflict, AuthMessages.ownerRequired);",
    replacement:
      "if (false) throw new CatalogError(ErrorCode.conflict, AuthMessages.ownerRequired);",
  },
] as const;
export const MutationTargets = [
  {
    source: MutationSettings.source,
    test: MutationSettings.test,
    filter: MutationSettings.filter,
    result: MutationSettings.result,
    report: MutationSettings.report,
    mutants: DashboardMutations,
  },
  {
    source: "packages/catalog/src/runs.ts",
    test: "testing/integration/catalog/run-guards.test.ts",
    filter: /packages\/catalog\/src\/runs\.ts$/,
    result: ".titan-delivery/documentation-stage/run-mutation.json",
    report: ".titan-delivery/documentation-stage/run-mutation.md",
    mutants: RunMutations,
  },
  {
    source: "packages/sdk/src/watch.ts",
    test: "testing/e2e/server/sdk-continuity.test.ts",
    filter: /packages\/sdk\/src\/watch\.ts$/,
    result: ".titan-delivery/documentation-stage/stream-mutation.json",
    report: ".titan-delivery/documentation-stage/stream-mutation.md",
    mutants: StreamMutations,
  },
  {
    source: "packages/catalog/src/templates.ts",
    test: "testing/integration/catalog/template-guards.test.ts",
    filter: /packages\/catalog\/src\/templates\.ts$/,
    result: ".titan-delivery/documentation-stage/template-mutation.json",
    report: ".titan-delivery/documentation-stage/template-mutation.md",
    mutants: TemplateMutations,
  },
  {
    source: "packages/catalog/src/migrations.ts",
    test: "testing/integration/catalog/migration-guards.test.ts",
    filter: /packages\/catalog\/src\/migrations\.ts$/,
    result: ".titan-delivery/documentation-stage/migration-mutation.json",
    report: ".titan-delivery/documentation-stage/migration-mutation.md",
    mutants: MigrationMutations,
  },
  {
    source: "packages/sdk/src/events.ts",
    test: "testing/unit/sdk/close.test.ts",
    filter: /packages\/sdk\/src\/events\.ts$/,
    result: ".titan-delivery/documentation-stage/sdk-close-mutation.json",
    report: ".titan-delivery/documentation-stage/sdk-close-mutation.md",
    mutants: SdkCloseMutations,
  },
  {
    source: "packages/server/src/registry.ts",
    test: "testing/integration/server/pipeline.test.ts",
    filter: /packages\/server\/src\/registry\.ts$/,
    result: ".titan-delivery/documentation-stage/pipeline-mutation.json",
    report: ".titan-delivery/documentation-stage/pipeline-mutation.md",
    mutants: PipelineMutations,
  },
  {
    source: "packages/server/src/events.ts",
    test: "testing/integration/server/pipeline.test.ts",
    filter: /packages\/server\/src\/events\.ts$/,
    result: ".titan-delivery/documentation-stage/stream-access-mutation.json",
    report: ".titan-delivery/documentation-stage/stream-access-mutation.md",
    mutants: StreamAccessMutations,
  },
  {
    source: "packages/server/src/registry.ts",
    test: "testing/integration/server/admission.test.ts",
    filter: /packages\/server\/src\/registry\.ts$/,
    result: ".titan-delivery/documentation-stage/admission-dispatch-mutation.json",
    report: ".titan-delivery/documentation-stage/admission-dispatch-mutation.md",
    mutants: AdmissionDispatchMutations,
  },
  {
    source: "packages/catalog/src/admission.ts",
    test: "testing/integration/server/admission.test.ts",
    filter: /packages\/catalog\/src\/admission\.ts$/,
    result: ".titan-delivery/documentation-stage/admission-store-mutation.json",
    report: ".titan-delivery/documentation-stage/admission-store-mutation.md",
    mutants: AdmissionStoreMutations,
  },
  {
    source: "packages/server/src/index.ts",
    test: "testing/integration/server/pipeline.test.ts",
    filter: /packages\/server\/src\/index\.ts$/,
    result: ".titan-delivery/documentation-stage/discovery-access-mutation.json",
    report: ".titan-delivery/documentation-stage/discovery-access-mutation.md",
    mutants: DiscoveryAccessMutations,
  },
  {
    source: "packages/catalog/src/people.ts",
    test: "testing/integration/catalog/people.test.ts",
    filter: /packages\/catalog\/src\/people\.ts$/,
    result: ".titan-delivery/documentation-stage/people-mutation.json",
    report: ".titan-delivery/documentation-stage/people-mutation.md",
    mutants: PeopleMutations,
  },
  {
    source: "packages/server/src/auth.ts",
    test: "testing/unit/server/auth.test.ts",
    filter: /packages\/server\/src\/auth\.ts$/,
    result: ".titan-delivery/documentation-stage/account-token-mutation.json",
    report: ".titan-delivery/documentation-stage/account-token-mutation.md",
    mutants: AccountTokenMutations,
  },
  {
    source: "packages/catalog/src/auth.ts",
    test: "testing/integration/catalog/auth-guards.test.ts",
    filter: /packages\/catalog\/src\/auth\.ts$/,
    result: ".titan-delivery/documentation-stage/owner-access-mutation.json",
    report: ".titan-delivery/documentation-stage/owner-access-mutation.md",
    mutants: OwnerAccessMutations,
  },
] as const;
export const MutationTargetsByGroup = {
  [MutationGroup.base]: MutationTargets,
  [MutationGroup.access]: RequestAccessMutationTargets,
  [MutationGroup.parallel]: ParallelMutationTargets,
  [MutationGroup.documentation]: DocumentationMutationTargets,
  [MutationGroup.writers]: WriterMutationTargets,
  [MutationGroup.telemetry]: TelemetryIndexMutationTargets,
} as const;
export const AllMutationTargets = [
  ...MutationTargets,
  ...RequestAccessMutationTargets,
  ...ParallelMutationTargets,
  ...DocumentationMutationTargets,
  ...WriterMutationTargets,
  ...TelemetryIndexMutationTargets,
] as const;
