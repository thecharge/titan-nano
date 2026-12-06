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

export const QaChecks = [
  {
    id: "formatting",
    commands: [HookCheckCommands[0], ["bun", "run", "check:format:docs"]],
    tests: ["testing/unit/policy/gates.test.ts"],
    limits: "Biome and dprint check owned source and documents.",
  },
  {
    id: "naming",
    commands: [["bun", "run", "check:structure"]],
    tests: ["testing/unit/policy/structure.test.ts"],
    limits: "File and declaration naming checks; semantic naming still needs review.",
  },
  {
    id: "depth",
    commands: [
      ["bun", "run", "check:structure"],
      ["bun", "run", "check:quality"],
    ],
    tests: ["testing/unit/policy/structure.test.ts", "testing/unit/policy/quality.test.ts"],
    limits: "Two control levels and measured function limits include tests and tooling.",
  },
  {
    id: "performance",
    commands: [],
    tests: ["testing/e2e/server/dashboard-performance.test.ts"],
    limits: "Browser editing bounds only; whole server workload qualification remains open.",
  },
  {
    id: "memory",
    commands: [],
    tests: ["testing/e2e/server/dashboard-performance.test.ts"],
    limits: "Retained browser heap and node growth only; server memory qualification remains open.",
  },
  {
    id: "integration",
    commands: [],
    tests: ["testing/integration/server/pipeline.test.ts"],
    limits: "Real server and PostgreSQL boundary checks.",
  },
  {
    id: "e2e",
    commands: [],
    tests: [
      "testing/e2e/server/installed-sdk.test.ts",
      "testing/e2e/server/native-clients.test.ts",
    ],
    limits: "Installed clients and protocol paths; native model decisions remain separate.",
  },
  {
    id: "security",
    commands: [
      ["bun", "run", "check:lint-policy"],
      ["bun", "run", "check:sast"],
      ["bun", "run", "check:boundaries"],
    ],
    tests: [
      "testing/unit/policy/sast.test.ts",
      "testing/e2e/server/auth.test.ts",
      "testing/e2e/server/item-privacy.test.ts",
    ],
    limits:
      "AST SAST rules (CWE-78/79/89/95/295/327), fresh secret scans, strict boundaries, and scoped access tests.",
  },
  {
    id: "knowledge",
    commands: [],
    tests: [
      "testing/e2e/server/skill-boundaries.test.ts",
      "testing/e2e/server/builtin-skills.test.ts",
    ],
    limits: "Checked skill discovery and instruction limits; ingestion trust remains open.",
  },
  {
    id: "mutation",
    commands: [],
    tests: ["testing/e2e/commands/mutation.test.ts"],
    limits: "Selected source mutations require assertion failures; timeouts never count as kills.",
  },
  {
    id: "behavior",
    commands: [],
    tests: ["testing/e2e/server/runs.test.ts"],
    limits: "Current workflow state and ownership behavior; host execution remains open.",
  },
  {
    id: "property",
    commands: [],
    tests: ["testing/integration/server/adversarial.test.ts"],
    limits: "Seeded request replay and saved-record invariants.",
  },
  {
    id: "chaos",
    commands: [],
    tests: ["testing/integration/server/cancellation-faults.test.ts"],
    limits: "Injected local transport failures and recovery; distributed chaos remains open.",
  },
  {
    id: "fuzz",
    commands: [],
    tests: ["testing/integration/server/adversarial.test.ts"],
    limits: "Bounded seeded malformed public requests with retained seeds.",
  },
  {
    id: "differential",
    commands: [],
    tests: ["testing/e2e/server/contracts.test.ts", "testing/e2e/server/project-accounts.test.ts"],
    limits: "Same contracts and project access across API, MCP and SDK.",
  },
  {
    id: "metamorphic",
    commands: [],
    tests: ["testing/integration/server/adversarial.test.ts"],
    limits: "Whitespace and object key order preserve saved meaning and retry behavior.",
  },
  {
    id: "monkey",
    commands: [],
    tests: ["testing/integration/server/adversarial.test.ts"],
    limits:
      "Seeded valid and invalid operation sequences with state checks; random browser actions remain open.",
  },
  {
    id: "requirements",
    commands: [["bun", "run", "check:specs"]],
    tests: ["testing/unit/policy/documents.test.ts"],
    limits: "Scenario and task mapping; pending acceptance blocks release.",
  },
  {
    id: "falsification",
    commands: [],
    tests: ["testing/e2e/commands/mutation.test.ts", "testing/e2e/commands/formal.test.ts"],
    limits:
      "Changed source rules and broken proof variants; independent product review remains open.",
  },
  {
    id: "crash",
    commands: [],
    tests: ["testing/integration/catalog/migration-process.test.ts"],
    limits: "Actual stopped migration processes and restart checks.",
  },
  {
    id: "formal",
    commands: [["bun", "run", "check:formal"]],
    tests: ["testing/e2e/commands/formal.test.ts"],
    limits: "Source-bound lease proof only; broader models remain open.",
  },
  {
    id: "regression",
    commands: [],
    tests: ["testing/integration/catalog/postgres-pipeline.test.ts"],
    limits: "Prepared query reply regression plus the complete offline test inventory.",
  },
  {
    id: "accessibility",
    commands: [],
    tests: ["testing/e2e/server/accessibility.test.ts"],
    limits: "Selected automated axe and keyboard cases; complete manual review remains open.",
  },
  {
    id: "sql",
    commands: [],
    tests: [
      "testing/integration/catalog/project-races.test.ts",
      "testing/integration/catalog/migrations.test.ts",
    ],
    limits: "Real PostgreSQL migrations, isolation and conflicts; query plan budgets remain open.",
  },
] as const;

export const QaSettings = { maximumLayers: 64, maximumChecks: 64, maximumText: 4096 } as const;

export const SastRule = {
  Eval: "eval",
  Function: "Function",
  RejectUnauthorized: "rejectUnauthorized",
  CreateHash: "createHash",
  WeakHashes: ["md5", "sha1"],
  Document: "document",
  DocumentWrites: ["write", "writeln"],
  ShellExecs: ["exec", "execSync"],
  UnsafeSql: "unsafe",
  CodeEval: "CWE-95-eval",
  CodeTls: "CWE-295-tls-bypass",
  CodeHash: "CWE-327-weak-hash",
  CodeDom: "CWE-79-document-write",
  CodeShell: "CWE-78-shell-exec",
  CodeSql: "CWE-89-sql-interpolation",
  TestFactoriesPrefix: "testing/factories/",
} as const;
