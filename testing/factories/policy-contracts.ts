import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  BootstrapEnvironmentSchema,
  ComponentEndpointSchema,
  DocumentationFormatSchema,
  HookChangeSchema,
  ItemAccessSchema,
  SourceReferenceSchema,
  SpellingConfigurationSchema,
} from "@titan/types";
import { workspaceRoot } from "./paths.ts";

export async function savedPolicyContract(file: string, changed: boolean) {
  const value = JSON.parse(await readFile(join(workspaceRoot, file), "utf8"));
  if (file === "cspell.json") {
    if (changed) value.overrides = [{ filename: ["**"], words: ["bypass"] }];
    return SpellingConfigurationSchema.safeParse(value).success;
  }
  if (changed) value.plugins.reverse();
  return DocumentationFormatSchema.safeParse(value).success;
}
export const acceptedHookChanges = [
  { path: "docs/readme.md", kind: "A", old_mode: "000000", new_mode: "100644" },
  { path: "docs/readme.md", kind: "D", old_mode: "100644", new_mode: "000000" },
  { path: "docs/readme.md", kind: "M", old_mode: "100644", new_mode: "100644" },
];
export const refusedHookChanges = [
  { path: "docs/../private.md", kind: "M", old_mode: "100644", new_mode: "100644" },
  { path: "docs/readme.md", kind: "A", old_mode: "100644", new_mode: "100644" },
  { path: "docs/readme.md", kind: "D", old_mode: "100644", new_mode: "100644" },
];
export function hookChangeContract(value: unknown) {
  return HookChangeSchema.safeParse(value).success;
}
export const simplePolicyCases = [
  {
    schema: BootstrapEnvironmentSchema,
    value: {
      databaseUrl: "postgres://fixture@localhost/fixture",
      port: 7734,
      databasePort: 65432,
      engine: "podman",
    },
    valid: true,
  },
  {
    schema: BootstrapEnvironmentSchema,
    value: {
      databaseUrl: "file:///private/state",
      port: 7734,
      databasePort: 65432,
      engine: "podman",
    },
    valid: false,
  },
  { schema: ComponentEndpointSchema, value: "https://example.com/api", valid: true },
  { schema: ComponentEndpointSchema, value: "not a URL", valid: false },
  {
    schema: ItemAccessSchema,
    value: { readers: ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"] },
    valid: true,
  },
  {
    schema: ItemAccessSchema,
    value: {
      readers: ["aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"],
    },
    valid: false,
  },
  {
    schema: SourceReferenceSchema,
    value: {
      sourceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      digest: "a".repeat(64),
      start: 10,
      end: 20,
    },
    valid: true,
  },
  {
    schema: SourceReferenceSchema,
    value: {
      sourceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      digest: "a".repeat(64),
      start: 20,
      end: 10,
    },
    valid: false,
  },
];
