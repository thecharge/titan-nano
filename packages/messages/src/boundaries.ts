export const VerificationMessage = {
  BoundaryBudget: "Package inventory exceeds its read allowance.",
  DuplicatePackage: "Workspace package names must be unique.",
  PublicContract: "Package needs public exports or an executable.",
} as const;
export const boundaryFinding = (name: string, file: string, rule: string, detail: string) =>
  `${name} ${file} ${rule}: ${detail}`;
export const boundarySummary = (workspaces: number, findings: number) =>
  `Package boundaries: ${workspaces} workspaces, ${findings} findings`;
export const packagePolicySummary = (workspaces: number, findings: number) =>
  `Package policy: ${workspaces} workspaces, ${findings} findings`;
