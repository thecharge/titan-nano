export const UpgradeMessages = {
  check:
    "Check a trusted release feed and verify signatures, digests, architecture, and schema compatibility.",
  policy: "Configure opt-in automatic upgrade policy without altering running services.",
  run: "Advance an exclusive upgrade journal through drain, backup, migration, verification, or rollback.",
  read: "Read the active release version, upgrade policy, feed status, and journal.",
  tampered:
    "This release candidate failed signature, digest, architecture, or schema compatibility verification.",
  automationDisabled: "Automatic upgrades are disabled; enable opt-in policy or trigger manually.",
  unsafeUpgradeAction: "Arbitrary commands and host Docker socket access are refused for upgrades.",
  backupRequired: "A checked backup is required before migration or verification.",
} as const;
