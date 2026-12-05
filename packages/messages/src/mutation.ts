export const MutationMessages = {
  baselineFailed: "The unchanged test bundle failed. Mutation scoring stopped.",
  missing: "A mutation no longer matches exactly once. Update the operator and its tests.",
  buildFailed: "The mutation bundle could not be built. No killed result is claimed.",
  timeout: "The mutation test did not complete. No killed result is claimed.",
  noAssertion: "The mutation test failed before an assertion. No killed result is claimed.",
  survived: "A mutation survived. Further source groups will not start.",
};
export function dashboardMutationReport(
  sourceHash: string,
  rows: readonly Record<string, string>[],
  source: string,
): string {
  return [
    "# Source mutation checks",
    "",
    `Scope: ${source}.`,
    "",
    "These are source mutations in isolated test bundles. They do not change the working source.",
    "",
    "The unchanged test bundle passed before any mutation ran.",
    "",
    `Source SHA-256: ${sourceHash}`,
    "",
    "| Mutation | Result |",
    "| --- | --- |",
    ...rows.map((row) => `| ${row.id} | ${row.status} |`),
    "",
    "This report covers only the named source and deliberate changes. It does not prove complete formal or mutation coverage.",
    "",
  ].join("\n");
}
