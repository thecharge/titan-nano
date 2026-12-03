export enum TestCleanupMessage {
  Preview = "Preview only. Add --apply to delete these test resources.",
  Applied = "Test cleanup completed.",
  Invalid = "Cleanup refused an invalid target, changed owner, linked path, or non-Titan project.",
  Failed = "Test cleanup failed. No global prune was attempted.",
}
