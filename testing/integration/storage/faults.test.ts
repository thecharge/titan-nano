import { expect, test } from "bun:test";
import { ArtifactStorageCode } from "@titan/constants";
import { ArtifactStorageError } from "@titan/storage";
import {
  boundedArtifactRead,
  failedArtifactDirectoryClose,
  failedArtifactObjectClose,
} from "../../factories/artifact-faults.ts";

test.each([1, 2])("checks a file across bounded partial reads: %s", async (count) => {
  expect(await boundedArtifactRead(count)).toMatchObject({ bytes: 4 });
});

test.each([-1, 3, 0.5, Number.NaN])(
  "refuses invalid filesystem read progress: %s",
  async (count) => {
    const error = await boundedArtifactRead(count);
    expect(error).toBeInstanceOf(ArtifactStorageError);
    expect(error).toHaveProperty("code", ArtifactStorageCode.Io);
  },
);

test.each([false, true])("closes both folders when parent close fails, both=%s", async (both) => {
  const result = await failedArtifactDirectoryClose(both);
  expect(result.error).toBeInstanceOf(ArtifactStorageError);
  expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidRoot);
  expect(String(result.error)).not.toContain("/private/");
  expect(result.state).toEqual({
    opened: 2,
    parentClosed: true,
    childClosed: true,
    parentCalls: 2,
  });
});

test.each([false, true])(
  "retains object refusal when cleanup fails, directory=%s",
  async (directory) => {
    const result = await failedArtifactObjectClose(directory);
    expect(result.error).toBeInstanceOf(ArtifactStorageError);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.InvalidObject);
    expect(String(result.error)).not.toContain("/private/");
    expect(result.closed).toBe(true);
  },
);
