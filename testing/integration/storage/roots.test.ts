import { expect, test } from "bun:test";
import { ArtifactStorageCode } from "@titan/constants";
import { ArtifactStorageError } from "@titan/storage";
import { ArtifactDirectoryIdentitySchema } from "@titan/types";
import {
  artifactRootPair,
  invalidArtifactRootIdentity,
  preciseArtifactRootIdentity,
} from "../../factories/artifact-roots.ts";

test.each(["siblings", "prefix", "cousins", "replaced"])(
  "keeps separate artifact roots independent: %s",
  async (mode) => {
    expect(await artifactRootPair(mode)).toEqual({
      error: null,
      stable: true,
      leftOpen: true,
      rightOpen: true,
    });
  },
);

test.each(["same", "nested", "parent", "moved-nested", "deep"])(
  "refuses overlapping or unchecked ancestry: %s",
  async (mode) => {
    const result = await artifactRootPair(mode);
    expect(result.error).toBeInstanceOf(ArtifactStorageError);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
    expect(result.stable).toBe(true);
    expect(result.leftOpen).toBe(true);
    expect(result.rightOpen).toBe(true);
    expect(String(result.error)).not.toContain("titan-artifact-roots-");
  },
);

test.each([false, true])("refuses an invalid root identity: %s", async (closed) => {
  const error = await invalidArtifactRootIdentity(closed);
  expect(error).toBeInstanceOf(ArtifactStorageError);
  expect(error).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
});

test.each([
  { device: "0", inode: "1" },
  { device: "18446744073709551615", inode: "9007199254740993" },
])("retains exact directory identity strings: %j", (identity) => {
  expect(ArtifactDirectoryIdentitySchema.parse(identity)).toEqual(identity);
});

test.each([
  { device: "-1", inode: "1" },
  { device: "1", inode: "" },
  { device: "1", inode: "1.5" },
  { device: "184467440737095516150", inode: "1" },
])("refuses an invalid directory identity: %j", (identity) => {
  expect(ArtifactDirectoryIdentitySchema.safeParse(identity).success).toBe(false);
});

test.each([
  { device: "0", inode: "9007199254740993" },
  { device: "18446744073709551615", inode: "18446744073709551615" },
])("keeps directory identities above numeric precision: %j", async ({ device, inode }) => {
  expect(await preciseArtifactRootIdentity(device, inode)).toEqual({ device, inode });
});
