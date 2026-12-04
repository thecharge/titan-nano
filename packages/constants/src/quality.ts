export const QualityLimits = {
  body: "body",
  statements: 50,
  branches: 20,
  duplicateTokens: 80,
  functions: 10000,
  files: 2000,
  productPrefixes: ["apps/", "packages/"],
} as const;
