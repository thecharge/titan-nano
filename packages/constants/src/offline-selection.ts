export const OfflineTestRoots = ["./testing/unit", "./testing/integration", "./testing/e2e"];
export const OfflineSelectionLimit = {
  Arguments: 256,
  PathCharacters: 4096,
  Files: 4096,
  Entries: 4096,
  Pattern: "testing/**/*",
} as const;
