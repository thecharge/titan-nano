export const sourceCommentCases = [
  { source: "const value = 1;", count: 0 },
  { source: "export async function read() { return 1; }", count: 0 },
  { source: "// forbidden\nconst value = 1;", count: 1 },
  { source: "/* forbidden */ const value = 1;", count: 1 },
];

export const asyncFileCases = [
  { source: "import { readFile } from 'node:fs/promises';", count: 0 },
  { source: "await Promise.resolve(1);", count: 0 },
  { source: "import { readFileSync } from 'node:fs';", count: 1 },
  { source: "const fs = require('fs');", count: 1 },
];

export const promiseCases = [
  { source: "await Promise.resolve(1);", count: 0 },
  { source: "await work();", count: 0 },
  { source: "await Promise.all([]);", count: 1 },
  { source: "await Promise['allSettled']([]);", count: 1 },
];

export const flatCases = [
  { source: "test('positive', () => expect(true).toBe(true));", count: 0 },
  {
    source: "test.each([1, 2])('positive', (value) => expect(value).toBeGreaterThan(0));",
    count: 0,
  },
  { source: "test('negative', () => { if (true) expect(true).toBe(true); });", count: 1 },
  {
    source: "test('negative', () => { for (const value of []) expect(value).toBe(1); });",
    count: 1,
  },
];

export const strictOptionCases = [
  { key: "strict", value: true, allowed: true },
  { key: "noUncheckedIndexedAccess", value: true, allowed: true },
  { key: "strict", value: false, allowed: false },
  { key: "noUncheckedIndexedAccess", value: false, allowed: false },
];

export const lintRuleCases = [
  { section: "nursery", key: "noFloatingPromises", value: "error", allowed: true },
  { section: "suspicious", key: "noImportCycles", value: "error", allowed: true },
  { section: "nursery", key: "noFloatingPromises", value: "warn", allowed: false },
  { section: "suspicious", key: "noImportCycles", value: "off", allowed: false },
];

export const lintPluginCases = [
  { index: 0, path: "./tooling/biome/no-inline-strings.grit", allowed: true },
  { index: 1, path: "./tooling/biome/no-local-types.grit", allowed: true },
  { index: 0, path: "./tooling/biome/missing.grit", allowed: false },
  { index: 1, path: "./tooling/biome/missing.grit", allowed: false },
];
