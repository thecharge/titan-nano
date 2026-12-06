export const QualityMessages = {
  limit: "Code quality inspection exceeded its read limit.",
  large: "Split this function into smaller steps.",
  branches: "Reduce the number of paths through this function.",
  duplicate: "Review these matching function bodies for shared code.",
  depth: "Use at most two nested control steps. Move a step into a named function.",
  name: "Use camel case for functions and Pascal case for classes and types.",
  file: "Use lowercase words with hyphens in source file names.",
  qa: "A required quality layer, hook command, or test is missing from the checked plan.",
} as const;
export function qualityLocation(file: string, line: number): string {
  return `${file}:${line}`;
}
export function qualitySummary(
  files: number,
  functions: number,
  statements: number,
  branches: number,
): string {
  return `Code quality: ${files} files, ${functions} functions, largest function ${statements} statements, most decision points ${branches}.`;
}

export function qualityFinding(location: string, message: string, previous = ""): string {
  return `${location}: ${message}${previous ? ` ${previous}` : ""}`;
}
