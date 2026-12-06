import { expect, test } from "bun:test";
import { structureFindings } from "../../../tooling/scripts/check-structure.ts";

test.each([
  "export function read() { if (ready) { for (const value of values) use(value); } }",
  "export class Catalog { read() { if (ready) use(); else if (waiting) wait(); } }",
  "const readValue = () => ready;",
  "class Catalog { get currentValue() { return ready; } }",
])("accepts shallow named source: %#", (source) => {
  expect(structureFindings(source, "source.ts")).toEqual([]);
});

test.each([
  "export function read() { if (ready) { for (const value of values) { if (value) use(value); } } }",
  "export function read() { try { for (const value of values) { if (value) use(value); } } finally { close(); } }",
])("rejects a third control level: %#", (source) => {
  expect(structureFindings(source, "source.ts")).toHaveLength(1);
});

test.each([
  "export function Bad_name() {}",
  "export class wrong_name {}",
  "const Bad_name = () => ready;",
  "class Catalog { wrong_name() {} }",
])("rejects unclear declaration names: %#", (source) => {
  expect(structureFindings(source, "source.ts")).toHaveLength(1);
});

test.each(["BadName.ts", "bad_name.ts"])("rejects inconsistent source file names: %s", (file) => {
  expect(structureFindings("export const ready = true;", file)).toHaveLength(1);
});
