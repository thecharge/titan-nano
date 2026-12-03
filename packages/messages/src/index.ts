export const installedSkill = (header: string, body: string): string =>
  `---\n${header}\n---\n\n${body}`;
export const invalidTitanSkill = "The Titan skill needs frontmatter and a body.";

export const guideSchemaSection = (schema: string): string =>
  `\n## Workflow file format\n\nThis JSON schema is the same text that \`titan schema\` prints.\n\n\`\`\`json\n${schema}\n\`\`\`\n`;
export const guideExampleSection = (name: string, text: string): string =>
  `\n### Example ${name}\n\n\`\`\`yaml\n${text.trimEnd()}\n\`\`\`\n`;
export const archivedPersonaName = (name: string, digest: string, extension: string): string =>
  `${name}.${digest}${extension}`;
export const guideExamplesHeading = "\n## Examples\n";

export const CliMessage = {
  Checked: "ok",
  Usage: "titan <command> [file|run-id] [options]",
  Pending: "not built yet",
  Preview: "preview",
  Readiness: "rejected preview; delivery repair in progress; live adapter validation pending",
  WorkflowRequired: "Supply a workflow file",
  RunRequired: "Supply an explicit run ID",
  HarnessRequired: "Use --harness claude, codex or antigravity",
  ProtocolJson: "The command uses protocol framing and rejects --json.",
} as const;

export * from "./agent-host.ts";
export * from "./approval-policy.ts";
export * from "./artifacts.ts";
export * from "./board.ts";
export * from "./claude.ts";
export * from "./cli.ts";
export * from "./cli-output.ts";
export * from "./codex.ts";
export * from "./command-capture.ts";
export * from "./config.ts";
export * from "./credentials.ts";
export * from "./dashboard.ts";
export * from "./document-checks.ts";
export * from "./document-links.ts";
export * from "./fake.ts";
export * from "./harness-detection.ts";
export * from "./hooks.ts";
export * from "./improvement.ts";
export * from "./knowledge.ts";
export * from "./lessons.ts";
export * from "./live-testing.ts";
export * from "./local-model.ts";
export * from "./native-tool-bridge.ts";
export * from "./native-tools.ts";
export * from "./policy-alarms.ts";
export * from "./postgres.ts";
export * from "./prerequisites.ts";
export * from "./requests.ts";
export * from "./run-hub.ts";
export * from "./runner.ts";
export * from "./script-sandbox.ts";
export * from "./server.ts";
export * from "./source-comments.ts";
export * from "./spelling.ts";
export * from "./streams.ts";
export * from "./submissions.ts";
export * from "./test-cleanup.ts";
export * from "./updates.ts";
export * from "./verification.ts";
export * from "./workflow.ts";
export * from "./workspace.ts";
