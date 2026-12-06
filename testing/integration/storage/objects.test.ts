import { expect, test } from "bun:test";
import { ArtifactStorageCode } from "@titan/constants";
import { ArtifactStorageError } from "@titan/storage";
import { ArtifactObjectFlagsSchema, ArtifactObjectKeySchema } from "@titan/types";
import {
  invalidArtifactRoot,
  refusedArtifactObject,
  savedArtifactObject,
} from "../../factories/artifact-objects.ts";

test.each([false, true])(
  "creates and reopens an anchored private artifact: %s",
  async (replace) => {
    const result = await savedArtifactObject(replace);
    expect(result.bytes).toEqual(Buffer.from("checked file"));
    expect(result.mode).toBe(0o600);
    expect(result.links).toBe(1);
    expect(result.inspected.bytes).toBe(result.bytes.length);
    expect(result.writable).toBe(false);
    expect(result.outside).toEqual([]);
    expect(ArtifactObjectKeySchema.safeParse(result.key).success).toBe(true);
  },
);

test.each(["symlink", "hard-link", "directory", "traversal", "existing"])(
  "refuses to create over an unsafe or existing object: %s",
  async (mode) => {
    const result = await refusedArtifactObject(mode, true);
    expect(result.error).toBeInstanceOf(ArtifactStorageError);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidObject);
    expect(String(result.error)).not.toContain("titan-artifact-object-refusal-");
    expect(result.privateBytes).toEqual(Buffer.from("private"));
  },
);

test.each(["symlink", "hard-link", "directory", "traversal", "missing"])(
  "refuses to read an unsafe or missing object: %s",
  async (mode) => {
    const result = await refusedArtifactObject(mode, false);
    expect(result.error).toBeInstanceOf(ArtifactStorageError);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidObject);
    expect(result.privateBytes).toEqual(Buffer.from("private"));
  },
);

test.each([false, true])("refuses an invalid root descriptor: %s", async (closed) => {
  const error = await invalidArtifactRoot(closed);
  expect(error).toBeInstanceOf(ArtifactStorageError);
  expect(error).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
});

test.each([
  { nonBlock: 1, noFollow: 2 },
  { nonBlock: 2048, noFollow: 131072 },
])("accepts object safety flags: %j", (flags) => {
  expect(ArtifactObjectFlagsSchema.safeParse(flags).success).toBe(true);
});

test.each([
  { nonBlock: 0, noFollow: 2 },
  { nonBlock: 1, noFollow: 0 },
])("refuses unavailable object safety flags: %j", (flags) => {
  expect(ArtifactObjectFlagsSchema.safeParse(flags).success).toBe(false);
});

test.each(["../private", "/etc/passwd", "", "00000000-0000-4000-8000-000000000000/child"])(
  "refuses a path in place of an opaque object key: %j",
  (key) => {
    expect(ArtifactObjectKeySchema.safeParse(key).success).toBe(false);
  },
);
