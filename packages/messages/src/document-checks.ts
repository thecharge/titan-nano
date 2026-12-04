import type { PlainFindingKind } from "@titan/constants";

export const documentCheckLimit = "Document checks exceeded their declared read limit.";
export const documentCheckInput = "Pass at least one document or directory.";
export const documentNotFile = "Document input is not a regular file or directory.";
export const plainFinding = (kind: PlainFindingKind, file: string, line: number, detail: string) =>
  `${kind} ${file}:${line} ${detail}`;
export const plainSummary = (files: number, findings: number) =>
  `${files} file(s) checked, ${findings} finding(s).`;

export const SpecificationMessage = {
  DuplicateTask: "Duplicate task ids.",
  MissingCommand: "Missing CLI command task.",
  CommandCount: "CLI task command count differs from its list.",
  AcceptanceHeader: "Acceptance map has missing, duplicated, or reordered columns.",
  AcceptanceRow: "Acceptance map has an invalid row width.",
  MissingMap: "Missing acceptance map.",
  Only: "Specification check only; no product tests ran.",
} as const;
export const specificationFinding = (subject: string, reason: string, value: string) =>
  `${subject}: ${reason}: ${value}`;
export const specificationSummary = (
  capabilities: number,
  requirements: number,
  scenarios: number,
  tasks: number,
  errors: number,
) =>
  `${capabilities} capabilities, ${requirements} requirements, ${scenarios} scenarios, ${tasks} tasks; ${errors} errors`;
export const specificationChecking = (name: string) => `Checking ${name}`;
export const specificationFailure = (message: string) => `FAIL ${message}`;
export const SpecificationReason = {
  Capabilities: "capability mismatch",
  DuplicateRequirement: "duplicate requirement",
  MissingRequired: "no SHALL/MUST",
  MissingScenario: "no scenario",
  DuplicateScenario: "duplicate scenario",
  MissingConditions: "missing WHEN/THEN",
  NamedScenario: "task names an absent scenario",
  DuplicateMapping: "duplicate acceptance mapping",
  UnknownScenario: "unknown acceptance scenario",
  RequirementMismatch: "acceptance requirement mismatch",
  AbsentTask: "acceptance map names absent task",
  Stage: "invalid acceptance stage",
  Level: "invalid acceptance test level",
  Status: "invalid acceptance status",
  CompletedPending: "completed task has pending scenario",
  MissingMapping: "missing acceptance mapping",
  AbsentCommand: "commands absent from CLI task",
  AbsentSpec: "absent spec",
} as const;
