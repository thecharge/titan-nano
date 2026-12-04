export const LeaseProofMessages = {
  invalidSource: "The lease proof accepts only the registered pure TypeScript check.",
  invalidTemplate: "The lease proof template must contain one checked body slot.",
  toolMissing:
    "Install Dafny 4.11.0 or give its folder with --toolchain. The check cannot be skipped.",
  toolChanged: "The proof tool files differ from the checked Dafny release.",
  checkFailed: "The lease proof did not complete with all required properties proved.",
  mutantSurvived:
    "A broken lease rule did not produce the required proof failure and counterexample.",
  missingMutation: "A lease proof mutation no longer matches exactly one source location.",
  buildFailed: "The checked lease function could not be built for its concrete checks.",
  witnessFailed: "A broken rule did not accept its independently checked unsafe input.",
  limits: [
    "This proof covers the pure lease decision, not database transactions or the whole service.",
    "The TypeScript translator, Dafny, its solver, and the local tool folder are trusted.",
    "Tool hashes identify checked files. They do not prevent another local process from changing those files later.",
    "Solver model output may contain invalid values. Separate concrete inputs are checked against the built TypeScript functions.",
    "The checked tool release is Linux x64. Other hosts and container architectures remain untested.",
  ],
} as const;

export function leaseProofBinary(left: string, operator: string, right: string): string {
  return `(${left} ${operator} ${right})`;
}
