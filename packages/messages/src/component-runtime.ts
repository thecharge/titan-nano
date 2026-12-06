export const ComponentRuntimeMessages = {
  discover: "Discover routes, circuit health, and redacted secret counts for a pinned component.",
  invoke: "Invoke a declared component route with request-key deduplication and fault isolation.",
  recover: "Reconcile uncertain component outcomes, retry failed jobs, cancel, or reset circuits.",
  jobs: "List scoped component jobs and execution states for the caller.",
  importPreview:
    "Preview a legacy bundle import for storage version compatibility and duplicates without writing.",
  importApply: "Apply a checked legacy import idempotently with safe resume after interruption.",
  notComponent: "This catalog item is not a component definition.",
  unknownRoute: "This route key is not declared on the pinned component revision.",
  circuitOpen:
    "This component circuit is open after repeated failures; reset it after checking health.",
  lostReply: "External reply was lost after dispatch; reconcile before repeating this write.",
  retryLimitReached:
    "This job reached its maximum retry limit or cannot be retried in its current state.",
  incompatibleStorage:
    "This legacy bundle storage version is newer than this Titan runtime supports.",
  duplicateImportKey: "Legacy import entries must have unique entry keys.",
} as const;
