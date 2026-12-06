export const VerificationMessages = {
  dryRun:
    "Plan required permissions, dependencies, and budget for a catalog item without running it or reserving spending.",
  verify:
    "Record an approved verification or evaluation report bound to an exact item revision and content digest.",
  publish:
    "Publish an exact catalog item revision only when every required verification report is current and passing.",
  exportItem:
    "Export a bounded, secret-free portable bundle of a catalog item and its pinned dependencies.",
  skillGuide:
    "Generate current operation skill guidance directly from the live operation registry and contract digest.",
  unsafeProofInput:
    "Verification requests must use approved properties and safe evidence labels without arbitrary commands or host paths.",
  missingProof:
    "Publication requires a current passing verification report for every required property on this exact revision.",
  retiredDependency: "A required dependency is retired or no longer readable.",
  exportLimit: "The portable export bundle exceeds the maximum allowed byte size.",
  staleContract: "The operation registry changed since the expected contract digest was recorded.",
  retiredItem: "A retired item cannot be published.",
} as const;
