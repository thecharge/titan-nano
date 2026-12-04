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
