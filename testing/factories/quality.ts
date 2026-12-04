export const qualityCases = [
  { source: "export function first(value: number) { return value + 1; }", findings: 0 },
  { source: "export const second = (values: number[]) => values.filter(Boolean);", findings: 0 },
  { source: `export function long() { ${"act();".repeat(51)} }`, findings: 1 },
  { source: `export function paths() { ${"if (flag) act();".repeat(21)} }`, findings: 1 },
];
export const duplicateQualityCases = [
  { first: "return 1;", second: "return 1;", findings: 0 },
  { first: "act();".repeat(20), second: "other();".repeat(20), findings: 0 },
  { first: "act();".repeat(20), second: "act();".repeat(20), findings: 1 },
  { first: "act();".repeat(21), second: "\n act(); ".repeat(21), findings: 1 },
];
