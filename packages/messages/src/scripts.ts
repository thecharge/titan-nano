export const ScriptExecutionMessages = {
  profiles:
    "Inspect available script language profiles and executor toolchains on this Titan host.",
  execute:
    "Execute a pinned catalog script revision inside bounded process limits with SHA-256 input and output digests.",
  history: "List bounded script execution attempts and checksums for the caller.",
  notScript: "This catalog item is not a script definition.",
  unavailableToolchain: "No supported local toolchain is available for this script language.",
  sqlReadOnlyRequired: "SQL script execution permits only single read-only SELECT statements.",
  timedOut: "Script execution exceeded its configured timeout limit.",
} as const;
