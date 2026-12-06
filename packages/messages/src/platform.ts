export const PlatformMessages = {
  operationStart: "Start a bounded durable async operation record for reconnect-safe polling.",
  operationUpdate: "Update an active async operation progress and state with expected revision.",
  operationStatus: "Read bounded async operation status without requiring optional MCP extensions.",
  starterSync:
    "Install or upgrade a versioned starter manifest while preserving user edits and removals.",
  starterEdit: "Save a user edit to an installed starter manifest so upgrades preserve it.",
  starterRemove: "Record a durable starter removal tombstone so startups do not reinstall it.",
  starterReset: "Run a checked hard reset of a starter manifest back to its canonical version.",
  starterList: "List installed and removed versioned starter manifests in the active workspace.",
  controlManifest:
    "Inspect the live dashboard control, setting, feature switch, and operation manifest.",
  missing: "This async operation or starter manifest is not available.",
  terminalState: "Completed, failed, or cancelled async operations cannot transition again.",
  resetConfirmRequired:
    "Explicit confirmReset approval is required before resetting starter content.",
  removedStarter: "Removed starter content cannot be edited before an explicit reset.",
} as const;
