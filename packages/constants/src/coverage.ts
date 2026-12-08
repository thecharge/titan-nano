export enum LcovTag {
  Source = "SF:",
  Line = "DA:",
  FunctionsFound = "FNF:",
  FunctionsHit = "FNH:",
  End = "end_of_record",
}
export enum CoverageRule {
  Missing = "missing_source",
  Lines = "uncovered_lines",
  Functions = "uncovered_functions",
}
export const CoverageFile = "coverage/lcov.info";
export const ProductSourceGlob = "{apps,packages}/*/src/**/*.{ts,tsx,mts,cts}";
export const InvalidCoverageMessage = "Coverage report is malformed or incomplete";
export const CoverageReadLimit = { Records: 4096, Lines: 1048576, LineBytes: 1048576 } as const;
export const ShardSettings = {
  environment: "TITAN_TEST_SHARDS",
  schemaPrefix: "titan_verify_shard",
  directory: "coverage/shard-",
  report: "/lcov.info",
  merged: "coverage/lcov.info",
  prepare: "tooling/scripts/prepare-tests.ts",
  schemaVariable: "TITAN_VERIFICATION_SCHEMA",
  coverageFlag: "--coverage-dir=",
  maximum: 8,
  functionName: "FN:",
  functionHits: "FNDA:",
  linesFound: "LF:",
  linesHit: "LH:",
  newline: "\n",
  comma: ",",
  zero: "0",
  deferred: ["testing/e2e/commands/mutation.test.ts"] as readonly string[],
  timeout: "--timeout=30000",
  config: "--config=tooling/bunfig.shard.toml",
  weights: "tooling/test-weights.json",
  defaultWeight: 5,
  failed: "Test shard failed:",
  junit: "--reporter=junit",
  junitFile: "--reporter-outfile=coverage/junit-",
  junitSuffix: ".xml",
  receipts: ".cache/titan-shard-receipts/",
  inputs: [
    "packages/**",
    "apps/**",
    "testing/**",
    "tooling/**",
    "package.json",
    "bun.lock",
    "bunfig.toml",
  ] as readonly string[],
  skipped: "node_modules",
  quiet: "ignore",
  show: "inherit",
} as const;
