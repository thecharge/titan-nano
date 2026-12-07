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
    search: "Start a run in Workflow runs to execute automated steps",
    replacement: "Saving this workflow immediately executes automated steps",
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
  testNameFlag: "--test-name-pattern=",
  testNameField: "testName",
  filename: "renderer.test.js",
  fixtureFilename: "fixture.js",
  fixtureField: "fixture",
  fixtureMarker: "import.meta.filename",
  stderr: "pipe",
  stdout: "ignore",
  timeout: 60000,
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
  projects: "project-spaces",
  artifacts: "artifact-storage",
  runBoundaries: "run-boundaries",
  runGuards: "run-guards",
  falsification: "falsification",
  intelligence: "intelligence",
  automations: "automations",
  artifactsDemands: "artifacts-demands",
  extensionsFederation: "extensions-federation",
  scripts: "scripts",
  components: "components",
  executors: "executors",
  reliability: "reliability",
  orgsAdapters: "orgs-adapters",
  ergonomics: "ergonomics",
  platform: "platform",
  verification: "verification",
  workflowChain: "workflow-chain",
  federationTransport: "federation-transport",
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
    id: "reclaim-a-live-step",
    testName: "refuses an unavailable step",
    search: "step.state === StepState.running && (step.expiresAt ?? 0) <= Date.now()",
    replacement: "step.state === StepState.running",
  },
  {
    id: "remove-final-byte-bound",
    testName: "preserves room for closing at the byte limit",
    search: "? 0 : RunLimits.finalBytes",
    replacement: "? 0 : Number.MAX_SAFE_INTEGER",
  },
  {
    id: "forget-final-byte-reservation",
    testName: "preserves room for closing at the byte limit",
    search: "? 0 : RunLimits.finalBytes",
    replacement: "? 0 : 0",
  },
  {
    id: "forget-final-history-reservation",
    testName: "preserves a final history slot",
    search: "record.history.length >= RunLimits.events",
    replacement: "false",
  },
  {
    id: "admit-removed-run-inputs",
    testName: "refuses removed inputs for new runs",
    search: "record.state === CatalogState.retired",
    replacement: "false",
  },
  {
    id: "ignore-claim-token",
    testName: "enforces the saved task claim guard",
    search: "token: step.token ?? TextSymbol.Empty",
    replacement: "token: request.token",
  },
  {
    id: "ignore-harness-session",
    testName: "enforces the saved task claim guard",
    search: "session: step.sessionId ?? TextSymbol.Empty",
    replacement: "session: request.sessionId",
  },
  {
    id: "ignore-run-revision",
    testName: "enforces the saved task claim guard",
    search: "record.revision !== request.expectedRevision",
    replacement: "false",
  },
  {
    id: "ignore-current-input-grants",
    testName: "refuses revoked run inputs",
    search: "for (const input of [record.workflow, ...record.inputs])",
    replacement: "for (const input of [])",
  },
  {
    id: "ignore-failed-task",
    testName: "retains exhausted work",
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
    search: "guardedEvents(open, { ...parameters, after }, active)",
    replacement: "guardedEvents(open, { ...parameters, after: parameters.after }, active)",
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
    id: "ignore-template-final-output-size",
    search: "if (bytes + Buffer.byteLength(tail) > Authoring.maximumOutput)",
    replacement: "if (false)",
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
export const RunInputMutations = [
  {
    id: "ignore-unique-input-limit",
    search: "if (pending.size >= RunLimits.inputs)",
    replacement: "if (false)",
  },
  {
    id: "admit-one-extra-unique-input",
    search: "if (pending.size >= RunLimits.inputs)",
    replacement: "if (pending.size > RunLimits.inputs)",
  },
  {
    id: "omit-nested-run-inputs",
    search: "enqueueInputs(pending, dependencies(record.content));",
    replacement: "enqueueInputs(pending, []);",
  },
] as const;
export const RunPagingMutations = [
  {
    id: "show-all-lookahead-runs",
    search: "const records = page.slice(0, DashboardSettings.page);",
    replacement: "const records = page;",
  },
  {
    id: "drop-run-page-lookahead",
    search: "{ after, limit: DashboardSettings.page + 1 },",
    replacement: "{ after, limit: DashboardSettings.page },",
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
    test: "testing/integration/catalog/people-write-guards.test.ts",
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
export const RunBoundaryMutationTargets = [
  {
    source: "packages/catalog/src/runs.ts",
    test: "testing/integration/catalog/run-inputs.test.ts",
    filter: /packages\/catalog\/src\/runs\.ts$/,
    result: ".titan-delivery/documentation-stage/run-input-mutation.json",
    report: ".titan-delivery/documentation-stage/run-input-mutation.md",
    mutants: RunInputMutations,
  },
  {
    source: "packages/server/src/dashboard-runs.ts",
    test: "testing/integration/server/run-paging.test.ts",
    filter: /packages\/server\/src\/dashboard-runs\.ts$/,
    result: ".titan-delivery/documentation-stage/run-paging-mutation.json",
    report: ".titan-delivery/documentation-stage/run-paging-mutation.md",
    mutants: RunPagingMutations,
  },
] as const;
export const ProjectMutationTargets = [
  {
    source: "packages/constants/src/projects.ts",
    test: "testing/integration/catalog/project-people.test.ts",
    filter: /packages\/constants\/src\/projects\.ts$/,
    result: ".titan-delivery/documentation-stage/project-people-mutation.json",
    report: ".titan-delivery/documentation-stage/project-people-mutation.md",
    mutants: [
      {
        id: "mix-members-from-another-shared-project",
        search:
          "WHERE member.workspace_id=$1 AND member.project_id=$2\n      AND titan_project_role",
        replacement:
          "WHERE member.workspace_id=$1 AND $2::uuid IS NOT NULL\n      AND titan_project_role",
      },
    ],
  },
  {
    source: "packages/constants/src/projects.ts",
    test: "testing/e2e/server/project-accounts.test.ts",
    filter: /packages\/constants\/src\/projects\.ts$/,
    result: ".titan-delivery/documentation-stage/project-history-mutation.json",
    report: ".titan-delivery/documentation-stage/project-history-mutation.md",
    mutants: [
      {
        id: "read-another-users-connection-history",
        search:
          "contextRevisions: `SELECT record FROM titan_project_context_revision\n    WHERE workspace_id=$1 AND identity_id=$2 AND context_id=$3",
        replacement:
          "contextRevisions: `SELECT record FROM titan_project_context_revision\n    WHERE workspace_id=$1 AND $2::uuid IS NOT NULL AND context_id=$3",
      },
    ],
  },
  {
    source: "packages/constants/src/projects.ts",
    test: "testing/integration/catalog/project-items.test.ts",
    filter: /packages\/constants\/src\/projects\.ts$/,
    result: ".titan-delivery/documentation-stage/project-scope-mutation.json",
    report: ".titan-delivery/documentation-stage/project-scope-mutation.md",
    mutants: [
      {
        id: "read-project-items-in-private-space",
        search: "COALESCE(content#>>'{access,projectId}',content->>'projectId') IS NULL",
        replacement: "true",
      },
      {
        id: "ignore-current-item-project",
        search: "AND titan_item_in_scope(current_version.content,space,actor,project)",
        replacement: "AND true",
      },
    ],
  },
  {
    source: "packages/catalog/src/project-access.ts",
    test: "testing/integration/catalog/project-items.test.ts",
    filter: /packages\/catalog\/src\/project-access\.ts$/,
    result: ".titan-delivery/documentation-stage/project-writer-mutation.json",
    report: ".titan-delivery/documentation-stage/project-writer-mutation.md",
    mutants: [
      {
        id: "allow-project-reader-writes",
        search: "member.role === AccessRole.reader",
        replacement: "false",
      },
    ],
  },
  {
    source: "packages/catalog/src/project-access.ts",
    test: "testing/integration/catalog/project-item-boundaries.test.ts",
    filter: /packages\/catalog\/src\/project-access\.ts$/,
    result: ".titan-delivery/documentation-stage/project-boundary-mutation.json",
    report: ".titan-delivery/documentation-stage/project-boundary-mutation.md",
    mutants: [
      {
        id: "ignore-selected-project-on-create",
        search: "if (itemProject(content) !== projectId)",
        replacement: "if (false)",
      },
      {
        id: "ignore-selected-project-on-write",
        search: "itemProject(content) !== projectId &&",
        replacement: "false &&",
      },
    ],
  },
  {
    source: "packages/constants/src/runs.ts",
    test: "testing/integration/catalog/project-runs.test.ts",
    filter: /packages\/constants\/src\/runs\.ts$/,
    result: ".titan-delivery/documentation-stage/project-stop-mutation.json",
    report: ".titan-delivery/documentation-stage/project-stop-mutation.md",
    mutants: [
      {
        id: "stop-another-owners-run",
        search: "AND owner_id=$3 FOR UPDATE",
        replacement: "AND $3::uuid IS NOT NULL FOR UPDATE",
      },
    ],
  },
  {
    source: "packages/catalog/src/project-contexts.ts",
    test: "testing/integration/catalog/project-contexts.test.ts",
    filter: /packages\/catalog\/src\/project-contexts\.ts$/,
    result: ".titan-delivery/documentation-stage/project-context-mutation.json",
    report: ".titan-delivery/documentation-stage/project-context-mutation.md",
    mutants: [
      {
        id: "exceed-active-project-connections",
        search: "count >= ProjectSettings.contexts",
        replacement: "count > ProjectSettings.contexts",
      },
    ],
  },
] as const;
export const ArtifactMutationTargets = [
  {
    source: "packages/server/src/artifact-operations.ts",
    test: "testing/integration/server/artifact-safety.test.ts",
    filter: /packages\/server\/src\/artifact-operations\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-service-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-service-mutation.md",
    mutants: [
      {
        id: "skip-service-artifact-root-checks",
        search: "catalog.artifacts.registerRoot(identity, input, checkArtifactRootRegistration)",
        replacement:
          'catalog.artifacts.registerRoot(identity, input, async () => ({ device: "1", inode: "1" }))',
      },
      {
        id: "lose-artifact-storage-error-contract",
        search: "if (error instanceof ArtifactStorageError)",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/storage/src/mounts.ts",
    test: "testing/unit/storage/mounts.test.ts",
    filter: /packages\/storage\/src\/mounts\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-mounts-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-mounts-mutation.md",
    mutants: [
      {
        id: "mix-artifact-filesystem-identities",
        search: "if (left.device !== right.device) return false;",
        replacement: "if (false) return false;",
      },
      {
        id: "trust-artifact-mount-display-path",
        search: "location: posix.join(ArtifactMountPathSchema.parse(checked.root), relative)",
        replacement: "location: posix.join(checked.point, relative)",
      },
      {
        id: "exceed-artifact-mount-count",
        search: "lines.length > ArtifactMountSettings.entries",
        replacement: "lines.length > 10240",
      },
    ],
  },
  {
    source: "packages/storage/src/roots.ts",
    test: "testing/integration/storage/mounts.test.ts",
    fixture: "testing/factories/artifact-mounts.ts",
    fixtureFilter: /testing\/factories\/artifact-mounts\.ts$/,
    filter: /packages\/storage\/src\/roots\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-mount-boundary-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-mount-boundary-mutation.md",
    mutants: [
      {
        id: "admit-overlapping-artifact-bind-mounts",
        search:
          "if (artifactMountsOverlap(await inspectArtifactMount(left), await inspectArtifactMount(right)))",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/catalog/src/artifact-roots.ts",
    test: "testing/integration/catalog/artifact-registration-guards.test.ts",
    filter: /packages\/catalog\/src\/artifact-roots\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-root-admission-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-root-admission-mutation.md",
    mutants: [
      {
        id: "race-artifact-root-registration",
        search: "await queryBeforeDeadline(transaction.unsafe(ArtifactRootSql.lock));",
        replacement: 'await transaction.unsafe("SELECT 1");',
      },
      {
        id: "change-artifact-registration-on-replay",
        search: "if (replay && replay.digest !== digest(request))",
        replacement: "if (false)",
      },
      {
        id: "admit-unapproved-root-project",
        search: "if (!allowed) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);",
        replacement: "if (false) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);",
      },
    ],
  },
  {
    source: "packages/constants/src/artifact-index.ts",
    test: "testing/integration/catalog/artifact-index-guards.test.ts",
    filter: /packages\/constants\/src\/artifact-index\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-index-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-index-mutation.md",
    mutants: [
      {
        id: "skip-artifact-metadata-scope",
        search: "const scopeRead = `titan_artifact_scope($1,scope,scope_id,$2::uuid,$3::uuid)`;",
        replacement: "const scopeRead = `$2::uuid IS NOT NULL AND $3::uuid IS NOT NULL`;",
      },
      {
        id: "skip-artifact-revision-scope",
        search: "AND titan_artifact_scope($1,a.scope,a.scope_id,$2::uuid,$3::uuid)",
        replacement: "AND $2::uuid IS NOT NULL AND $3::uuid IS NOT NULL",
      },
      {
        id: "publish-artifact-with-pending-revision",
        search: "CASE WHEN state='ready' THEN 'ready' ELSE NULL END",
        replacement: "CASE WHEN state='never' THEN 'ready' ELSE NULL END",
      },
    ],
  },
  {
    source: "packages/storage/src/roots.ts",
    test: "testing/integration/storage/roots.test.ts",
    filter: /packages\/storage\/src\/roots\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-separation-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-separation-mutation.md",
    mutants: [
      {
        id: "admit-file-as-artifact-root",
        search: "if (!state.isDirectory())",
        replacement: "if (false)",
      },
      {
        id: "round-artifact-device-identity",
        search: "device: state.dev.toString(),",
        replacement: "device: Number(state.dev).toString(),",
      },
      {
        id: "round-artifact-inode-identity",
        search: "inode: state.ino.toString(),",
        replacement: "inode: Number(state.ino).toString(),",
      },
    ],
  },
  {
    source: "packages/storage/src/objects.ts",
    test: "testing/integration/storage/objects.test.ts",
    filter: /packages\/storage\/src\/objects\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-objects-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-objects-mutation.md",
    mutants: [
      {
        id: "overwrite-existing-artifact-object",
        search: "objectFlags() | constants.O_CREAT | constants.O_EXCL | constants.O_RDWR",
        replacement: "objectFlags() | constants.O_CREAT | constants.O_RDWR",
      },
      {
        id: "follow-artifact-object-links",
        search: "checked.nonBlock | checked.noFollow",
        replacement: "checked.nonBlock",
      },
      {
        id: "read-hard-linked-artifact-object",
        search: "!state.isFile() || state.nlink !== 1",
        replacement: "!state.isFile()",
      },
      {
        id: "open-artifact-revision-for-writes",
        search: "objectFlags() | constants.O_RDONLY",
        replacement: "objectFlags() | constants.O_RDWR",
      },
    ],
  },
  {
    source: "packages/storage/src/bytes.ts",
    test: "testing/unit/storage/bytes.test.ts",
    filter: /packages\/storage\/src\/bytes\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-bytes-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-bytes-mutation.md",
    mutants: [
      {
        id: "ignore-artifact-checksum",
        search: "if (checksum !== plan.checksum)",
        replacement: "if (false)",
      },
      {
        id: "ignore-artifact-final-size",
        search: "if (progress.bytes !== plan.bytes)",
        replacement: "if (false)",
      },
      {
        id: "ignore-artifact-write-buffer-limit",
        search: "const end = Math.min(offset + buffer.length, value.byteLength);",
        replacement: "const end = value.byteLength;",
      },
      {
        id: "write-excess-artifact-bytes",
        search: "if (value.byteLength > plan.bytes - progress.bytes)",
        replacement: "if (false)",
      },
      {
        id: "reuse-mutable-artifact-source",
        search: "buffer.set(value.subarray(offset, end));",
        replacement: "buffer = Buffer.from(value.buffer, value.byteOffset + offset, end - offset);",
      },
    ],
  },
  {
    source: "packages/storage/src/inspect.ts",
    test: "testing/integration/storage/inspection.test.ts",
    filter: /packages\/storage\/src\/inspect\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-inspection-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-inspection-mutation.md",
    mutants: [
      {
        id: "trust-declared-artifact-checksum",
        search: "if (checksum !== plan.checksum)",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/storage/src/directories.ts",
    test: "testing/integration/storage/directories.test.ts",
    filter: /packages\/storage\/src\/directories\.ts$/,
    result: ".titan-delivery/documentation-stage/artifact-roots-mutation.json",
    report: ".titan-delivery/documentation-stage/artifact-roots-mutation.md",
    mutants: [
      {
        id: "follow-artifact-root-links",
        search: "constants.O_RDONLY | checked.directory | checked.noFollow",
        replacement: "constants.O_RDONLY | checked.directory",
      },
    ],
  },
] as const;
export const FalsificationMutationTargets = [
  {
    source: "packages/catalog/src/arbitration.ts",
    test: "testing/unit/catalog/arbitration.test.ts",
    filter: /packages\/catalog\/src\/arbitration\.ts$/,
    result: ".titan-delivery/documentation-stage/falsification-mutation.json",
    report: ".titan-delivery/documentation-stage/falsification-mutation.md",
    mutants: [
      {
        id: "allow-direct-self-challenge",
        search: "if (check.builderId !== null && check.callerId === check.builderId) return false;",
        replacement: "if (false) return false;",
      },
      {
        id: "ignore-prior-builder-exposure",
        search: "if (check.builders.includes(check.callerId)) return false;",
        replacement: "if (false) return false;",
      },
      {
        id: "allow-same-persona-falsification",
        search:
          "if (check.builderPersonaId !== null && check.challengerPersona?.id === check.builderPersonaId)",
        replacement: "if (false)",
      },
      {
        id: "ignore-candidate-digest-binding",
        search: "(entry) => entry.candidateDigest === check.candidateDigest,",
        replacement: "() => true,",
      },
      {
        id: "accept-refuted-candidate",
        search:
          "if (current.some((entry) => entry.verdict === ChallengeVerdict.refuted)) return false;",
        replacement: "if (false) return false;",
      },
      {
        id: "count-builder-pass-as-independent",
        search:
          "entry.actorId !== check.builderId &&\n      !check.builders.includes(entry.actorId),",
        replacement: "true,",
      },
      {
        id: "skip-required-challenger-coverage",
        search:
          "if (passes.length === 0) return false;\n  if (check.requiredChallengers.length === 0) return true;",
        replacement: "if (passes.length === 0) return false;\n  if (true) return true;",
      },
    ],
  },
  {
    source: "packages/catalog/src/validation.ts",
    test: "testing/unit/catalog/arbitration.test.ts",
    filter: /packages\/catalog\/src\/validation\.ts$/,
    result: ".titan-delivery/documentation-stage/workflow-challenger-mutation.json",
    report: ".titan-delivery/documentation-stage/workflow-challenger-mutation.md",
    mutants: [
      {
        id: "allow-self-challenger-in-workflow",
        search: "if (ids.size !== challengers.length || (persona !== null && ids.has(persona.id)))",
        replacement: "if (ids.size !== challengers.length)",
      },
      {
        id: "allow-duplicate-challengers-in-workflow",
        search: "if (ids.size !== challengers.length || (persona !== null && ids.has(persona.id)))",
        replacement: "if (persona !== null && ids.has(persona.id))",
      },
    ],
  },
] as const;
export const IntelligenceMutationTargets = [
  {
    source: "packages/catalog/src/ingestion-checks.ts",
    test: "testing/e2e/server/intelligence.test.ts",
    filter: /packages\/catalog\/src\/ingestion-checks\.ts$/,
    result: ".titan-delivery/documentation-stage/ingestion-checks-mutation.json",
    report: ".titan-delivery/documentation-stage/ingestion-checks-mutation.md",
    mutants: [
      {
        id: "skip-deadline-coverage-check",
        search: "if (match && token && !claim.includes(token)) omitted.push(match[0]);",
        replacement: "if (false && match && token) omitted.push(match[0]);",
      },
      {
        id: "ignore-quantifier-rejection",
        search:
          "if (IngestionLimits.quantifierPattern.test(formula)) return FormalOutcome.unsupported;",
        replacement: "if (false) return FormalOutcome.unsupported;",
      },
      {
        id: "ignore-evaluator-probability-range",
        search:
          "Number.isFinite(entry.probability) && entry.probability >= 0 && entry.probability <= 1,",
        replacement: "Number.isFinite(entry.probability),",
      },
      {
        id: "count-copied-sources-independently",
        search: "left.copiedFromId === right.id ||\n    right.copiedFromId === left.id",
        replacement: "false",
      },
    ],
  },
  {
    source: "packages/catalog/src/calibration.ts",
    test: "testing/e2e/server/intelligence.test.ts",
    filter: /packages\/catalog\/src\/calibration\.ts$/,
    result: ".titan-delivery/documentation-stage/calibration-mutation.json",
    report: ".titan-delivery/documentation-stage/calibration-mutation.md",
    mutants: [
      {
        id: "allow-contaminated-calibration-pass",
        search: "!contaminated &&\n    falseAcceptanceRate <= record.maxFalseAcceptance &&",
        replacement: "true &&\n    falseAcceptanceRate <= record.maxFalseAcceptance &&",
      },
      {
        id: "allow-silent-label-replacement",
        search:
          "if (!reason)\n    throw new CatalogError(ErrorCode.conflict, CalibrationMessages.adjudicationReasonRequired);",
        replacement:
          "if (false) throw new CatalogError(ErrorCode.conflict, CalibrationMessages.adjudicationReasonRequired);",
      },
      {
        id: "allow-automatic-gate-without-valid-report",
        search:
          "if (request.requestedMode === GateMode.automatic && !validReport)\n        throw new CatalogError(ErrorCode.conflict, CalibrationMessages.gateBlocked);",
        replacement:
          "if (false) throw new CatalogError(ErrorCode.conflict, CalibrationMessages.gateBlocked);",
      },
    ],
  },
] as const;
export const AutomationMutationTargets = [
  {
    source: "packages/catalog/src/schedule-clock.ts",
    test: "testing/e2e/server/automations.test.ts",
    filter: /packages\/catalog\/src\/schedule-clock\.ts$/,
    result: ".titan-delivery/documentation-stage/schedule-clock-mutation.json",
    report: ".titan-delivery/documentation-stage/schedule-clock-mutation.md",
    mutants: [
      {
        id: "allow-out-of-range-cron-field",
        search:
          "if (!Number.isInteger(start) || !Number.isInteger(end) || start < min || end > max || start > end)",
        replacement: "if (!Number.isInteger(start) || !Number.isInteger(end))",
      },
      {
        id: "allow-six-field-cron",
        search: "if (fields.length !== AutomationLimits.cronFields) invalid();",
        replacement: "if (false) invalid();",
      },
      {
        id: "skip-dst-first-repeat",
        search: "if (repeated && dstPolicy === DstPolicy.first) continue;",
        replacement: "if (false) continue;",
      },
      {
        id: "skip-dst-gap-policy",
        search: "if (jumped && dstPolicy === DstPolicy.skip) continue;",
        replacement: "if (false) continue;",
      },
    ],
  },
  {
    source: "packages/catalog/src/automations.ts",
    test: "testing/e2e/server/automations.test.ts",
    filter: /packages\/catalog\/src\/automations\.ts$/,
    result: ".titan-delivery/documentation-stage/automations-mutation.json",
    report: ".titan-delivery/documentation-stage/automations-mutation.md",
    mutants: [
      {
        id: "allow-emulation-live-escape",
        search:
          "if (request.mode === EmulationMode.emulate && request.attemptLiveEscape)\n        throw new CatalogError(ErrorCode.denied, AutomationMessages.emulationEscape);",
        replacement:
          "if (false) throw new CatalogError(ErrorCode.denied, AutomationMessages.emulationEscape);",
      },
      {
        id: "allow-blind-retry-on-uncertain-effect",
        search:
          "if (current.uncertainEffect && request.retry && !request.reconcileUncertain)\n        throw new CatalogError(ErrorCode.conflict, AutomationMessages.uncertainEffectBlocked);",
        replacement:
          "if (false) throw new CatalogError(ErrorCode.conflict, AutomationMessages.uncertainEffectBlocked);",
      },
      {
        id: "allow-prompt-injection-signal",
        search:
          "if (AutomationLimits.injectionPattern.test(request.payload))\n    throw new CatalogError(ErrorCode.denied, AutomationMessages.forgedSignal);",
        replacement:
          "if (false) throw new CatalogError(ErrorCode.denied, AutomationMessages.forgedSignal);",
      },
    ],
  },
] as const;
export const ArtifactsDemandsMutationTargets = [
  {
    source: "packages/storage/src/s3.ts",
    test: "testing/e2e/server/artifacts-demands.test.ts",
    filter: /packages\/storage\/src\/s3\.ts$/,
    result: ".titan-delivery/documentation-stage/s3-adapter-mutation.json",
    report: ".titan-delivery/documentation-stage/s3-adapter-mutation.md",
    mutants: [
      {
        id: "ignore-s3-etag-check",
        search: "if (!headReply.ok || !etag.includes(expectedChecksum))",
        replacement: "if (!headReply.ok)",
      },
      {
        id: "ignore-s3-range-status",
        search:
          "if (\n    rangeReply.status !== ArtifactTransferLimits.partialStatus ||\n    ranged !== ArtifactTransferLimits.probeSlice\n  )",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/catalog/src/demands.ts",
    test: "testing/e2e/server/artifacts-demands.test.ts",
    filter: /packages\/catalog\/src\/demands\.ts$/,
    result: ".titan-delivery/documentation-stage/demands-mutation.json",
    report: ".titan-delivery/documentation-stage/demands-mutation.md",
    mutants: [
      {
        id: "allow-self-challenged-delivery-packet",
        search:
          "const independentChallenge = request.challengerActorId !== request.builderActorId;",
        replacement: "const independentChallenge = true;",
      },
      {
        id: "allow-release-without-authority",
        search: "if (current.ownerId !== identity.identityId || !request.releaseAuthorityGranted)",
        replacement: "if (current.ownerId !== identity.identityId)",
      },
    ],
  },
] as const;
export const ExtensionsFederationMutationTargets = [
  {
    source: "packages/catalog/src/extensions.ts",
    test: "testing/e2e/server/extensions-federation.test.ts",
    filter: /packages\/catalog\/src\/extensions\.ts$/,
    result: ".titan-delivery/documentation-stage/extensions-mutation.json",
    report: ".titan-delivery/documentation-stage/extensions-mutation.md",
    mutants: [
      {
        id: "allow-forbidden-extension-capability",
        search:
          "if (capabilities.some((cap) => ExtensionLimits.forbiddenCapabilities.includes(cap)))",
        replacement: "if (false)",
      },
      {
        id: "allow-remove-depended-extension",
        search:
          "(item) => item.id !== current.id && item.dependencies.includes(current.namespace),",
        replacement: "() => false,",
      },
    ],
  },
  {
    source: "packages/catalog/src/federation.ts",
    test: "testing/e2e/server/extensions-federation.test.ts",
    filter: /packages\/catalog\/src\/federation\.ts$/,
    result: ".titan-delivery/documentation-stage/federation-mutation.json",
    report: ".titan-delivery/documentation-stage/federation-mutation.md",
    mutants: [
      {
        id: "allow-parent-private-resource-pull",
        search: "if (request.visibility === GraphVisibility.private && request.requestedByParent)",
        replacement: "if (false)",
      },
      {
        id: "allow-shared-write-without-quorum",
        search: "if (request.visibility === GraphVisibility.shared && !request.quorumAvailable)",
        replacement: "if (false)",
      },
    ],
  },
] as const;
export const ScriptExecutionMutationTargets = [
  {
    source: "packages/catalog/src/scripts.ts",
    test: "testing/e2e/server/scripts-pipeline.test.ts",
    filter: /packages\/catalog\/src\/scripts\.ts$/,
    result: ".titan-delivery/documentation-stage/scripts-mutation.json",
    report: ".titan-delivery/documentation-stage/scripts-mutation.md",
    mutants: [
      {
        id: "allow-sql-write-statement",
        search:
          "if (\n    !ScriptExecutionLimits.sqlSelectPattern.test(trimmed) ||\n    ScriptExecutionLimits.sqlWritePattern.test(trimmed)\n  )",
        replacement: "if (false)",
      },
      {
        id: "allow-non-script-execution",
        search: "if (catalogItem.content.kind !== CatalogKind.script)",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/server/src/script-runner.ts",
    test: "testing/e2e/server/scripts-pipeline.test.ts",
    filter: /packages\/server\/src\/script-runner\.ts$/,
    result: ".titan-delivery/documentation-stage/script-runner-mutation.json",
    report: ".titan-delivery/documentation-stage/script-runner-mutation.md",
    mutants: [
      {
        id: "mark-timeout-as-completed",
        search: "const status = timedOut\n    ? ScriptExecutionStatus.timedOut",
        replacement: "const status = false\n    ? ScriptExecutionStatus.timedOut",
      },
    ],
  },
] as const;
export const ComponentRuntimeMutationTargets = [
  {
    source: "packages/catalog/src/component-runtime.ts",
    test: "testing/e2e/server/component-runtime.test.ts",
    filter: /packages\/catalog\/src\/component-runtime\.ts$/,
    result: ".titan-delivery/documentation-stage/component-runtime-mutation.json",
    report: ".titan-delivery/documentation-stage/component-runtime-mutation.md",
    mutants: [
      {
        id: "allow-unknown-component-route",
        search: "if (!item.content.routes.some((route) => route.key === request.routeKey))",
        replacement: "if (false)",
      },
      {
        id: "ignore-open-component-circuit",
        search: "if (circuit.opened)",
        replacement: "if (false)",
      },
      {
        id: "allow-incompatible-legacy-storage",
        search: "if (request.storageVersion > ComponentRuntimeLimits.supportedStorageVersion)",
        replacement: "if (false)",
      },
    ],
  },
] as const;
export const ExecutorMutationTargets = [
  {
    source: "packages/catalog/src/executors.ts",
    test: "testing/e2e/server/executors.test.ts",
    filter: /packages\/catalog\/src\/executors\.ts$/,
    result: ".titan-delivery/documentation-stage/executors-mutation.json",
    report: ".titan-delivery/documentation-stage/executors-mutation.md",
    mutants: [
      {
        id: "allow-overlapping-file-claim",
        search: "if (requestedClaims.some((file) => held.has(file)))",
        replacement: "if (false)",
      },
      {
        id: "ignore-stale-lease-token",
        search:
          "if (job.leaseToken !== leaseToken || (job.leaseExpiresAt !== null && now >= job.leaseExpiresAt))",
        replacement: "if (false)",
      },
      {
        id: "ignore-changed-dependency-invalidation",
        search:
          "const dependencyUnchanged = request.currentDependencyDigest === job.dependencyDigest;",
        replacement: "const dependencyUnchanged = true;",
      },
      {
        id: "allow-budget-exceeded",
        search: "if (request.budgetUsed > job.budgetLimit)",
        replacement: "if (false)",
      },
    ],
  },
] as const;
export const ReliabilityMutationTargets = [
  {
    source: "packages/server/src/formal-solver.ts",
    test: "testing/e2e/server/reliability.test.ts",
    filter: /packages\/server\/src\/formal-solver\.ts$/,
    result: ".titan-delivery/documentation-stage/formal-solver-mutation.json",
    report: ".titan-delivery/documentation-stage/formal-solver-mutation.md",
    mutants: [
      {
        id: "allow-unsupported-quantifier",
        search:
          "if (allLiterals.some((literal) => ReliabilityLimits.quantifierPattern.test(literal)))",
        replacement: "if (false)",
      },
      {
        id: "ignore-solver-resource-limit",
        search:
          "if (allClauses.length > request.maxClauses || variables.size > request.maxVariables)",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/catalog/src/reliability.ts",
    test: "testing/e2e/server/reliability.test.ts",
    filter: /packages\/catalog\/src\/reliability\.ts$/,
    result: ".titan-delivery/documentation-stage/reliability-mutation.json",
    report: ".titan-delivery/documentation-stage/reliability-mutation.md",
    mutants: [
      {
        id: "ignore-replay-grant-check",
        search: "if (!grantsOk)",
        replacement: "if (false)",
      },
      {
        id: "allow-cause-chain-loop",
        search: "if (repeats > 1) return CauseStopReason.loopDetected;",
        replacement: "if (false) return CauseStopReason.loopDetected;",
      },
    ],
  },
] as const;
export const OrgsAdaptersMutationTargets = [
  {
    source: "packages/catalog/src/organizations.ts",
    test: "testing/e2e/server/orgs-adapters.test.ts",
    filter: /packages\/catalog\/src\/organizations\.ts$/,
    result: ".titan-delivery/documentation-stage/organizations-mutation.json",
    report: ".titan-delivery/documentation-stage/organizations-mutation.md",
    mutants: [
      {
        id: "allow-service-dependency-cycle",
        search:
          "if (stack.has(key)) throw new CatalogError(ErrorCode.conflict, OrgMessages.serviceCycle);",
        replacement: "if (stack.has(key)) return;",
      },
      {
        id: "allow-private-service-in-public-plan",
        search: "if (plan.publiclyListed && service.privateOnly)",
        replacement: "if (false)",
      },
      {
        id: "allow-removing-last-owner",
        search: "if (!remaining.some((member) => member.role === OrgMemberRole.owner))",
        replacement: "if (false)",
      },
      {
        id: "allow-purge-under-legal-hold",
        search: "if (request.action === OrgLifecycleAction.purgeItem && org.legalHold)",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/catalog/src/adapters.ts",
    test: "testing/e2e/server/orgs-adapters.test.ts",
    filter: /packages\/catalog\/src\/adapters\.ts$/,
    result: ".titan-delivery/documentation-stage/adapters-mutation.json",
    report: ".titan-delivery/documentation-stage/adapters-mutation.md",
    mutants: [
      {
        id: "ignore-webhook-signature",
        search:
          "if (!verifyHmac(connection.webhookSecret, request.rawPayload, request.signatureHex))",
        replacement: "if (false)",
      },
      {
        id: "allow-revoked-adapter-dispatch",
        search:
          "if (connection.revoked || now >= connection.tokenExpiresAt)\n        throw new CatalogError(ErrorCode.denied, AdapterMessages.revokedOrExpired);\n      if (!connection.scopes.includes(request.requiredScope))",
        replacement:
          "if (false)\n        throw new CatalogError(ErrorCode.denied, AdapterMessages.revokedOrExpired);\n      if (!connection.scopes.includes(request.requiredScope))",
      },
    ],
  },
] as const;
export const ErgonomicsMutationTargets = [
  {
    source: "packages/server/src/discovery.ts",
    test: "testing/e2e/server/ergonomics.test.ts",
    filter: /packages\/server\/src\/discovery\.ts$/,
    result: ".titan-delivery/documentation-stage/ergonomics-mutation.json",
    report: ".titan-delivery/documentation-stage/ergonomics-mutation.md",
    mutants: [
      {
        id: "ignore-unknown-capability-describe",
        search:
          "if (!found) throw new CatalogError(ErrorCode.missing, DiscoveryMessages.unknownOperation);",
        replacement: "if (!found) selected = [];",
      },
      {
        id: "drop-required-fields-list",
        search: "requiredFields: props.filter((key) => reqSet.has(key)),",
        replacement: "requiredFields: [],",
      },
    ],
  },
] as const;
export const PlatformMutationTargets = [
  {
    source: "packages/catalog/src/platform.ts",
    test: "testing/e2e/server/platform.test.ts",
    filter: /packages\/catalog\/src\/platform\.ts$/,
    result: ".titan-delivery/documentation-stage/platform-mutation.json",
    report: ".titan-delivery/documentation-stage/platform-mutation.md",
    mutants: [
      {
        id: "allow-terminal-async-op-reopen",
        search: "if (TerminalAsyncOpStates.has(current.state))",
        replacement: "if (false)",
      },
      {
        id: "overwrite-edited-starter-on-upgrade",
        search: "activeBody: existing.customized ? existing.activeBody : request.body,",
        replacement: "activeBody: request.body,",
      },
      {
        id: "reinstall-removed-starter-on-upgrade",
        search: "if (existing.state === StarterState.removed)",
        replacement: "if (false)",
      },
      {
        id: "allow-unconfirmed-starter-reset",
        search: "if (!request.confirmReset)",
        replacement: "if (false)",
      },
    ],
  },
] as const;
export const VerificationMutationTargets = [
  {
    source: "packages/catalog/src/verification.ts",
    test: "testing/e2e/server/verification.test.ts",
    filter: /packages\/catalog\/src\/verification\.ts$/,
    result: ".titan-delivery/documentation-stage/verification-mutation.json",
    report: ".titan-delivery/documentation-stage/verification-mutation.md",
    mutants: [
      {
        id: "skip-unsafe-proof-check",
        search: "if (VerificationLimits.unsafePathPattern.test(value))",
        replacement: "if (false)",
      },
      {
        id: "publish-without-passing-proof",
        search: "entry.status === VerificationStatus.passed &&",
        replacement: "true &&",
      },
      {
        id: "allow-retired-dry-run-dependency",
        search: "if (!allowRetired && dep.state === CatalogState.retired)",
        replacement: "if (false)",
      },
    ],
  },
  {
    source: "packages/server/src/discovery.ts",
    test: "testing/e2e/server/verification.test.ts",
    filter: /packages\/server\/src\/discovery\.ts$/,
    result: ".titan-delivery/documentation-stage/skill-guide-mutation.json",
    report: ".titan-delivery/documentation-stage/skill-guide-mutation.md",
    mutants: [
      {
        id: "ignore-stale-skill-guide-digest",
        search: "request.expectedContractDigest !== contractDigest",
        replacement: "false",
      },
    ],
  },
  {
    source: "packages/telemetry/src/context.ts",
    test: "testing/e2e/server/boundaries-telemetry.test.ts",
    filter: /packages\/telemetry\/src\/context\.ts$/,
    result: ".titan-delivery/documentation-stage/telemetry-context-mutation.json",
    report: ".titan-delivery/documentation-stage/telemetry-context-mutation.md",
    mutants: [
      {
        id: "allow-sensitive-telemetry-baggage",
        testName: "propagates W3C traceparent",
        search: "if (TelemetryContextLimits.sensitiveKeyPattern.test(entry.key))",
        replacement: "if (false)",
      },
    ],
  },
] as const;
export const WorkflowChainMutationTargets = [
  {
    source: "packages/server/src/workflow-executor.ts",
    test: "testing/e2e/server/composable-chain.test.ts",
    filter: /packages\/server\/src\/workflow-executor\.ts$/,
    result: ".titan-delivery/documentation-stage/workflow-chain-mutation.json",
    report: ".titan-delivery/documentation-stage/workflow-chain-mutation.md",
    mutants: [
      {
        id: "skip-step-input-mapping",
        testName: "chains 5 real HTTP APIs",
        search: "outputs.get(upstream) ?? TextSymbol.Empty",
        replacement: "TextSymbol.Empty",
      },
      {
        id: "skip-upstream-readiness",
        testName: "chains 5 real HTTP APIs",
        search: "upstream.state === StepState.accepted || upstream.state === StepState.reported",
        replacement: "true",
      },
    ],
  },
  {
    source: "packages/server/src/component-runner.ts",
    test: "testing/e2e/server/composable-chain.test.ts",
    filter: /packages\/server\/src\/component-runner\.ts$/,
    result: ".titan-delivery/documentation-stage/component-mcp-mutation.json",
    report: ".titan-delivery/documentation-stage/component-mcp-mutation.md",
    mutants: [
      {
        id: "corrupt-mcp-rpc-method",
        testName: "chains 5 real HTTP APIs",
        search: "method: RunChainSettings.mcpToolMethod,",
        replacement: "method: toolName,",
      },
    ],
  },
] as const;
export const FederationTransportMutationTargets = [
  {
    source: "packages/server/src/federation-transport.ts",
    test: "testing/e2e/server/live-multi-titan-federation.test.ts",
    filter: /packages\/server\/src\/federation-transport\.ts$/,
    result: ".titan-delivery/documentation-stage/federation-transport-mutation.json",
    report: ".titan-delivery/documentation-stage/federation-transport-mutation.md",
    mutants: [
      {
        id: "leak-private-records-over-federation",
        testName: "replicates shared graph records across 3 live Titan servers",
        search: "if (entry.visibility !== GraphVisibility.shared || entry.retracted)",
        replacement: "if (false)",
      },
      {
        id: "ignore-revoked-federation-link",
        testName: "replicates shared graph records across 3 live Titan servers",
        search: "if (localNode.linkState !== FederationLinkState.connected)",
        replacement: "if (false)",
      },
    ],
  },
] as const;
export const MutationTargetsByGroup = {
  [MutationGroup.base]: MutationTargets.filter((target) => target.mutants !== RunMutations),
  [MutationGroup.access]: RequestAccessMutationTargets,
  [MutationGroup.parallel]: ParallelMutationTargets,
  [MutationGroup.documentation]: DocumentationMutationTargets,
  [MutationGroup.writers]: WriterMutationTargets,
  [MutationGroup.telemetry]: TelemetryIndexMutationTargets,
  [MutationGroup.projects]: ProjectMutationTargets,
  [MutationGroup.artifacts]: ArtifactMutationTargets,
  [MutationGroup.runBoundaries]: RunBoundaryMutationTargets,
  [MutationGroup.runGuards]: MutationTargets.filter((target) => target.mutants === RunMutations),
  [MutationGroup.falsification]: FalsificationMutationTargets,
  [MutationGroup.intelligence]: IntelligenceMutationTargets,
  [MutationGroup.automations]: AutomationMutationTargets,
  [MutationGroup.artifactsDemands]: ArtifactsDemandsMutationTargets,
  [MutationGroup.extensionsFederation]: ExtensionsFederationMutationTargets,
  [MutationGroup.scripts]: ScriptExecutionMutationTargets,
  [MutationGroup.components]: ComponentRuntimeMutationTargets,
  [MutationGroup.executors]: ExecutorMutationTargets,
  [MutationGroup.reliability]: ReliabilityMutationTargets,
  [MutationGroup.orgsAdapters]: OrgsAdaptersMutationTargets,
  [MutationGroup.ergonomics]: ErgonomicsMutationTargets,
  [MutationGroup.platform]: PlatformMutationTargets,
  [MutationGroup.verification]: VerificationMutationTargets,
  [MutationGroup.workflowChain]: WorkflowChainMutationTargets,
  [MutationGroup.federationTransport]: FederationTransportMutationTargets,
} as const;
export const AllMutationTargets = [
  ...FederationTransportMutationTargets,
  ...WorkflowChainMutationTargets,
  ...VerificationMutationTargets,
  ...PlatformMutationTargets,
  ...ErgonomicsMutationTargets,
  ...OrgsAdaptersMutationTargets,
  ...ReliabilityMutationTargets,
  ...ExecutorMutationTargets,
  ...ComponentRuntimeMutationTargets,
  ...ScriptExecutionMutationTargets,
  ...ExtensionsFederationMutationTargets,
  ...ArtifactsDemandsMutationTargets,
  ...AutomationMutationTargets,
  ...IntelligenceMutationTargets,
  ...FalsificationMutationTargets,
  ...ArtifactMutationTargets,
  ...ProjectMutationTargets,
  ...MutationTargets,
  ...RunBoundaryMutationTargets,
  ...RequestAccessMutationTargets,
  ...ParallelMutationTargets,
  ...DocumentationMutationTargets,
  ...WriterMutationTargets,
  ...TelemetryIndexMutationTargets,
] as const;
