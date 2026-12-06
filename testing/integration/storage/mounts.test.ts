import { expect, test } from "bun:test";
import { ArtifactStorageCode } from "@titan/constants";
import {
  actualArtifactMount,
  changedArtifactMountIdentity,
  mountedArtifactRoots,
} from "../../factories/artifact-mounts.ts";

test.each(["current", "renamed"])("checks a live directory's kernel mount: %s", async (mode) => {
  const result = await actualArtifactMount(mode);
  expect(result.result).toHaveProperty("device", expect.stringMatching(/^\d+:\d+$/));
  expect(result.result).toHaveProperty("location", expect.stringContaining(result.name));
  expect(result.open).toBe(true);
});
test.each(["closed", "deleted", "file"])(
  "refuses an unavailable mount identity: %s",
  async (mode) => {
    const result = await actualArtifactMount(mode);
    expect(result.result).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
    expect(String(result.result)).not.toContain("titan-mount-");
  },
);
test.each(["device", "inode", "file"])(
  "refuses a changed descriptor identity: %s",
  async (mode) => {
    expect(await changedArtifactMountIdentity(mode)).toHaveProperty(
      "code",
      ArtifactStorageCode.InvalidRoot,
    );
  },
);

test.each(["siblings", "prefix"])("keeps isolated bind mounts separate: %s", async (mode) => {
  await expect(mountedArtifactRoots(mode)).resolves.toBe("separate");
});
test.each(["nested", "reverse"])(
  "refuses overlapping bind mounts in an isolated namespace: %s",
  async (mode) => {
    await expect(mountedArtifactRoots(mode)).resolves.toBe(ArtifactStorageCode.InvalidRoot);
  },
);
