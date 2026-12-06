import { expect, test } from "bun:test";
import { ArtifactStorageCode } from "@titan/constants";
import { ArtifactStorageError } from "@titan/storage";
import { ArtifactDirectoryFlagsSchema, ArtifactLocalRootSchema } from "@titan/types";
import {
  anchoredArtifactDirectory,
  rejectedArtifactDirectory,
} from "../../factories/artifact-directories.ts";

test.each([false, true])("keeps file access on the checked directory: %s", async (replace) => {
  const result = await anchoredArtifactDirectory(replace);
  expect(result.saved.byteLength).toBe(0);
  expect(result.outside).toEqual(Buffer.from("private"));
});

test.each(["link", "parent", "file", "missing"])(
  "refuses an unsafe artifact directory: %s",
  async (mode) => {
    const result = await rejectedArtifactDirectory(mode);
    expect(result.error).toBeInstanceOf(ArtifactStorageError);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
    expect(String(result.error)).not.toContain("titan-artifact-root-refusal-");
    expect(result.privateBytes).toEqual(Buffer.from("private"));
  },
);

test.each(["/tmp/files", "/srv/titan/artifacts"])("accepts an absolute root: %s", (path) => {
  expect(ArtifactLocalRootSchema.safeParse(path).success).toBe(true);
});

test.each([
  { directory: 1, noFollow: 2 },
  { directory: 65536, noFollow: 131072 },
])("accepts available directory safety flags: %j", (flags) => {
  expect(ArtifactDirectoryFlagsSchema.safeParse(flags).success).toBe(true);
});

test.each([
  { directory: 0, noFollow: 2 },
  { directory: 1, noFollow: 0 },
  { directory: undefined, noFollow: undefined },
])("refuses unavailable directory safety flags: %j", (flags) => {
  expect(ArtifactDirectoryFlagsSchema.safeParse(flags).success).toBe(false);
});

test.each([
  "/",
  "relative",
  "/tmp/../private",
  "/tmp/./private",
  "/tmp//private",
  "/tmp/",
  "/tmp/\u0000file",
  "/tmp/\\file",
])("refuses unsafe root syntax: %j", (path) => {
  expect(ArtifactLocalRootSchema.safeParse(path).success).toBe(false);
});
