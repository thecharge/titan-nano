export const QualityMessages = {
  limit: "Code quality inspection exceeded its read limit.",
  large: "Split this function into smaller steps.",
  branches: "Reduce the number of paths through this function.",
  duplicate: "Review these matching function bodies for shared code.",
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
