export const QualityLimits = {
  body: "body",
  statements: 50,
  branches: 20,
  duplicateTokens: 80,
  functions: 10000,
  files: 2000,
} as const;

export const StructureLimits = {
  depth: 2,
  findings: 10000,
  functionName: /^[a-z][A-Za-z0-9]*$/,
  typeName: /^[A-Z][A-Za-z0-9]*$/,
  fileName: /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\.test|\.d)?\.tsx?$/,
} as const;
