export const ArtifactTransferMessages = {
  uploadStart: "Start a bounded artifact upload session with expected size, checksum, and quota.",
  uploadComplete: "Write verified bytes and atomically mark an artifact revision ready.",
  uploadCancel: "Cancel a pending upload session without altering any prior ready revision.",
  downloadRange: "Read a verified byte range or conditional ETag check from a ready artifact.",
  updateMetadata: "Update artifact name, tags, and metadata within the caller's permitted scope.",
  remove: "Mark a permitted artifact deleted while preserving audit records.",
  recover: "Reconcile interrupted uploads and deletions and check backup manifest digests.",
  s3Check:
    "Verify an S3-compatible storage profile (MinIO, RustFS, or S3) without restarting Titan.",
  quotaExceeded: "This upload exceeds the declared byte quota.",
  checksumMismatch: "Uploaded bytes do not match the expected length or SHA-256 checksum.",
  uploadClosed: "This upload session is no longer pending.",
} as const;
