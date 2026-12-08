import { HookCheckCommands } from "./hooks.ts";

export const QaLayers = [
  "formatting",
  "naming",
  "depth",
  "performance",
  "memory",
  "integration",
  "e2e",
  "security",
  "knowledge",
  "mutation",
  "behavior",
  "property",
  "chaos",
  "fuzz",
  "differential",
  "metamorphic",
  "monkey",
  "requirements",
  "falsification",
  "crash",
  "formal",
  "regression",
  "accessibility",
  "sql",
] as const;

export const QaTestCommand = ["bun", "test"] as const;

export const QaCiCommands = [["bun", "run", "test:mutation"]] as const;

export const QaChecks = [
  {
    id: "formatting",
    tool: "Biome 2.6.8 and dprint 0.65.0",
    commands: [HookCheckCommands[0], ["bun", "run", "check:format:docs"]],
    tests: ["testing/unit/policy/gates.test.ts"],
    fixtures: ["testing/unit/policy/gates.test.ts"],
    report: "Console output and exit status of the commands.",
    limits: "Biome and dprint check owned source and documents.",
  },
  {
    id: "naming",
    tool: "Custom structure check (TypeScript AST); no external naming tool yet",
    commands: [["bun", "run", "check:structure"]],
    tests: ["testing/unit/policy/structure.test.ts"],
    fixtures: ["testing/unit/policy/structure.test.ts"],
    report: "Console output and exit status of the command.",
    limits: "File and declaration naming checks; semantic naming still needs review.",
  },
  {
    id: "depth",
    tool: "Custom structure and quality checks (TypeScript AST); no external tool yet",
    commands: [
      ["bun", "run", "check:structure"],
      ["bun", "run", "check:quality"],
    ],
    tests: ["testing/unit/policy/structure.test.ts", "testing/unit/policy/quality.test.ts"],
    fixtures: ["testing/unit/policy/structure.test.ts", "testing/unit/policy/quality.test.ts"],
    report: "Console output and exit status of the commands.",
    limits: "Two control levels and measured function limits include tests and tooling.",
  },
  {
    id: "performance",
    tool: "Playwright 1.65.2 with Chromium",
    commands: [[...QaTestCommand, "testing/e2e/server/dashboard-performance.test.ts"]],
    tests: ["testing/e2e/server/dashboard-performance.test.ts"],
    fixtures: [],
    report: "Bun test output and exit status.",
    limits:
      "Browser editing bounds only; whole server workload qualification remains open. No negative fixture yet.",
  },
  {
    id: "memory",
    tool: "Playwright 1.65.2 with Chromium heap counters",
    commands: [[...QaTestCommand, "testing/e2e/server/dashboard-performance.test.ts"]],
    tests: ["testing/e2e/server/dashboard-performance.test.ts"],
    fixtures: [],
    report: "Bun test output and exit status.",
    limits:
      "Retained browser heap and node growth only; server memory qualification remains open. No negative fixture yet.",
  },
  {
    id: "integration",
    tool: "Bun test against a real PostgreSQL server",
    commands: [[...QaTestCommand, "testing/integration/server/pipeline.test.ts"]],
    tests: ["testing/integration/server/pipeline.test.ts"],
    fixtures: [],
    report: "Bun test output and exit status.",
    limits: "Real server and PostgreSQL boundary checks. No negative fixture yet.",
  },
  {
    id: "e2e",
    tool: "Bun test with the installed SDK and the MCP SDK client",
    commands: [
      [
        ...QaTestCommand,
        "testing/e2e/server/installed-sdk.test.ts",
        "testing/e2e/server/native-clients.test.ts",
      ],
    ],
    tests: [
      "testing/e2e/server/installed-sdk.test.ts",
      "testing/e2e/server/native-clients.test.ts",
    ],
    fixtures: ["testing/e2e/server/installed-sdk.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Installed clients and protocol paths; native model decisions remain separate.",
  },
  {
    id: "security",
    tool: "Semgrep (rules in tooling/semgrep/rules.yml), secretlint 14.0.1",
    commands: [
      ["bun", "run", "check:lint-policy"],
      ["bun", "run", "check:sast"],
      ["bun", "run", "check:boundaries"],
    ],
    tests: [
      "testing/integration/policy/semgrep.test.ts",
      "testing/e2e/server/auth.test.ts",
      "testing/e2e/server/item-privacy.test.ts",
    ],
    fixtures: ["testing/integration/policy/semgrep.test.ts"],
    report: "Semgrep console output and exit status; secretlint output.",
    limits:
      "Semgrep rules for code, shell, DOM, hash and SQL injection, fresh secret scans, strict boundaries, and scoped access tests.",
  },
  {
    id: "knowledge",
    tool: "Bun test over skill discovery",
    commands: [
      [
        ...QaTestCommand,
        "testing/e2e/server/skill-boundaries.test.ts",
        "testing/e2e/server/builtin-skills.test.ts",
      ],
    ],
    tests: [
      "testing/e2e/server/skill-boundaries.test.ts",
      "testing/e2e/server/builtin-skills.test.ts",
    ],
    fixtures: ["testing/e2e/server/skill-boundaries.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Checked skill discovery and instruction limits; ingestion trust remains open.",
  },
  {
    id: "mutation",
    tool: "Stryker 10.1.1 on packages/streams",
    commands: [["bun", "run", "test:mutation"]],
    tests: ["testing/integration/policy/mutation-test.test.ts"],
    fixtures: ["testing/integration/policy/mutation-test.test.ts"],
    report: ".titan-delivery/mutation/stryker-streams.json",
    limits:
      "Stryker mutates packages/streams only; survivors below the break score of 80 fail. Other packages remain open.",
  },
  {
    id: "behavior",
    tool: "Bun test over the run workflow",
    commands: [[...QaTestCommand, "testing/e2e/server/runs.test.ts"]],
    tests: ["testing/e2e/server/runs.test.ts"],
    fixtures: ["testing/e2e/server/runs.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Current workflow state and ownership behavior; host execution remains open.",
  },
  {
    id: "property",
    tool: "Bun test with seeded replay; no property tool yet",
    commands: [[...QaTestCommand, "testing/integration/server/adversarial.test.ts"]],
    tests: ["testing/integration/server/adversarial.test.ts"],
    fixtures: ["testing/integration/server/adversarial.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Seeded request replay and saved-record invariants. A property tool is still open.",
  },
  {
    id: "chaos",
    tool: "Bun test with injected transport faults",
    commands: [[...QaTestCommand, "testing/integration/server/cancellation-faults.test.ts"]],
    tests: ["testing/integration/server/cancellation-faults.test.ts"],
    fixtures: ["testing/integration/server/cancellation-faults.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Injected local transport failures and recovery; distributed chaos remains open.",
  },
  {
    id: "fuzz",
    tool: "Bun test with seeded malformed requests; no fuzz tool yet",
    commands: [[...QaTestCommand, "testing/integration/server/adversarial.test.ts"]],
    tests: ["testing/integration/server/adversarial.test.ts"],
    fixtures: ["testing/integration/server/adversarial.test.ts"],
    report: "Bun test output and exit status.",
    limits:
      "Bounded seeded malformed public requests with retained seeds. A fuzz tool is still open.",
  },
  {
    id: "differential",
    tool: "Bun test across the API, MCP and SDK",
    commands: [
      [
        ...QaTestCommand,
        "testing/e2e/server/contracts.test.ts",
        "testing/e2e/server/project-accounts.test.ts",
      ],
    ],
    tests: ["testing/e2e/server/contracts.test.ts", "testing/e2e/server/project-accounts.test.ts"],
    fixtures: ["testing/e2e/server/contracts.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Same contracts and project access across API, MCP and SDK.",
  },
  {
    id: "metamorphic",
    tool: "Bun test with transformed requests",
    commands: [[...QaTestCommand, "testing/integration/server/adversarial.test.ts"]],
    tests: ["testing/integration/server/adversarial.test.ts"],
    fixtures: ["testing/integration/server/adversarial.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Whitespace and object key order preserve saved meaning and retry behavior.",
  },
  {
    id: "monkey",
    tool: "Bun test with seeded operation sequences",
    commands: [[...QaTestCommand, "testing/integration/server/adversarial.test.ts"]],
    tests: ["testing/integration/server/adversarial.test.ts"],
    fixtures: ["testing/integration/server/adversarial.test.ts"],
    report: "Bun test output and exit status.",
    limits:
      "Seeded valid and invalid operation sequences with state checks; random browser actions remain open.",
  },
  {
    id: "requirements",
    tool: "Custom spec check over OpenSpec files; no external tool",
    commands: [["bun", "run", "check:specs"]],
    tests: ["testing/unit/policy/documents.test.ts"],
    fixtures: ["testing/unit/policy/documents.test.ts"],
    report: "Console output and exit status of the command.",
    limits: "Scenario and task mapping; pending acceptance blocks release.",
  },
  {
    id: "falsification",
    tool: "Titan v2 runs with an independent falsifier; Dafny broken-proof variants",
    commands: [[...QaTestCommand, "testing/e2e/commands/formal.test.ts"]],
    tests: ["testing/e2e/commands/formal.test.ts"],
    fixtures: ["testing/e2e/commands/formal.test.ts"],
    report: "Bun test output; the run record in the Titan audit log.",
    limits:
      "Changed source rules and broken proof variants; independent product review remains open.",
  },
  {
    id: "crash",
    tool: "Bun test that stops real migration processes",
    commands: [[...QaTestCommand, "testing/integration/catalog/migration-process.test.ts"]],
    tests: ["testing/integration/catalog/migration-process.test.ts"],
    fixtures: [],
    report: "Bun test output and exit status.",
    limits: "Actual stopped migration processes and restart checks. No negative fixture yet.",
  },
  {
    id: "formal",
    tool: "Dafny 4.11.0",
    commands: [["bun", "run", "check:formal"]],
    tests: ["testing/e2e/commands/formal.test.ts"],
    fixtures: ["testing/unit/policy/lease-proof.test.ts"],
    report: "Dafny console output and exit status.",
    limits: "Source-bound lease proof only; broader models remain open.",
  },
  {
    id: "regression",
    tool: "Bun test over the offline inventory with PostgreSQL",
    commands: [[...QaTestCommand, "testing/integration/catalog/postgres-pipeline.test.ts"]],
    tests: ["testing/integration/catalog/postgres-pipeline.test.ts"],
    fixtures: [],
    report: "Bun test output and exit status.",
    limits:
      "Prepared query reply regression plus the complete offline test inventory. No negative fixture yet.",
  },
  {
    id: "accessibility",
    tool: "axe-core through @axe-core/playwright 4.14.1",
    commands: [[...QaTestCommand, "testing/e2e/server/accessibility.test.ts"]],
    tests: ["testing/e2e/server/accessibility.test.ts"],
    fixtures: [],
    report: "Bun test output and exit status.",
    limits:
      "Selected automated axe and keyboard cases; complete manual review remains open. No negative fixture yet.",
  },
  {
    id: "sql",
    tool: "Real PostgreSQL with Bun test",
    commands: [
      [
        ...QaTestCommand,
        "testing/integration/catalog/project-races.test.ts",
        "testing/integration/catalog/migrations.test.ts",
      ],
    ],
    tests: [
      "testing/integration/catalog/project-races.test.ts",
      "testing/integration/catalog/migrations.test.ts",
    ],
    fixtures: ["testing/integration/catalog/project-races.test.ts"],
    report: "Bun test output and exit status.",
    limits: "Real PostgreSQL migrations, isolation and conflicts; query plan budgets remain open.",
  },
] as const;

export const QaSettings = { maximumLayers: 64, maximumChecks: 64, maximumText: 4096 } as const;

export const SemgrepRun = {
  executable: "semgrep",
  override: "TITAN_SEMGREP",
  rules: "tooling/semgrep/rules.yml",
  args: ["scan", "--metrics=off", "--disable-version-check", "--error", "--quiet"],
  configFlag: "--config",
  excludeFlag: "--exclude",
  excludes: ["node_modules", ".titan-delivery", "coverage"],
  targets: ["packages", "apps", "tooling", "testing"],
  inherit: "inherit",
} as const;
