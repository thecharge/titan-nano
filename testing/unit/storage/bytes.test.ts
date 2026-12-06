import { expect, test } from "bun:test";
import { ArtifactStorageCode } from "@titan/constants";
import { ArtifactStorageError } from "@titan/storage";
import {
  artifactChecksum,
  changedSourceArtifact,
  failedArtifactCancellation,
  interruptedArtifact,
  rejectedArtifact,
  savedArtifact,
} from "../../factories/artifact-bytes.ts";

test.each([
  { text: "file", maximumWrite: 1 },
  { text: "a🙂file", maximumWrite: 2 },
  { text: "", maximumWrite: 4 },
  { text: "two chunks", maximumWrite: 64 },
])("saves checked artifact bytes: %j", async ({ text, maximumWrite }) => {
  const receipt = {
    bytes: Buffer.byteLength(text),
    checksum: artifactChecksum(Buffer.from(text)),
  };
  await expect(savedArtifact(text, maximumWrite)).resolves.toMatchObject({
    bytes: Buffer.from(text),
    receipt,
    stored: receipt,
    locked: false,
  });
});

test.each([
  { mode: "short", code: ArtifactStorageCode.Size },
  { mode: "long", code: ArtifactStorageCode.Size },
  { mode: "checksum", code: ArtifactStorageCode.Checksum },
  { mode: "empty", code: ArtifactStorageCode.Empty },
  { mode: "existing", code: ArtifactStorageCode.InvalidFile },
  { mode: "directory", code: ArtifactStorageCode.InvalidFile },
  { mode: "zero-write", code: ArtifactStorageCode.Io },
  { mode: "over-write", code: ArtifactStorageCode.Io },
  { mode: "stat-error", code: ArtifactStorageCode.Io },
  { mode: "write-error", code: ArtifactStorageCode.Io },
  { mode: "sync-error", code: ArtifactStorageCode.Io },
])("refuses an unsafe artifact transfer: %j", async ({ mode, code }) => {
  const result = await rejectedArtifact(mode);
  expect(result.error).toBeInstanceOf(ArtifactStorageError);
  expect(result.error).toHaveProperty("code", code);
  expect(String(result.error)).not.toContain("/private/");
  expect(result.locked).toBe(false);
});

test.each(["long", "empty-declaration"])(
  "refuses excess bytes before writing: %s",
  async (mode) => {
    const result = await rejectedArtifact(mode);
    expect(result.error).toHaveProperty("code", ArtifactStorageCode.Size);
    expect(result.state.writes).toBe(0);
    expect(result.state.syncs).toBe(0);
  },
);

test.each([
  { mode: "before-start", code: ArtifactStorageCode.Cancelled },
  { mode: "during-read", code: ArtifactStorageCode.Cancelled },
  { mode: "deadline", code: ArtifactStorageCode.Deadline },
  { mode: "cancel-rejection", code: ArtifactStorageCode.Cancelled },
  { mode: "deadline-rejection", code: ArtifactStorageCode.Deadline },
])("stops an interrupted transfer: %j", async ({ mode, code }) => {
  const result = await interruptedArtifact(mode);
  expect(result.error).toHaveProperty("code", code);
  expect(result.state.writes).toBe(0);
  expect(result.state.syncs).toBe(0);
  expect(result.locked).toBe(false);
  expect(result.cancelled).toBe(Number(mode !== "before-start"));
});

test.each([false, true])("copies source bytes before asynchronous writes: %s", async (mutate) => {
  await expect(changedSourceArtifact(mutate)).resolves.toMatchObject({
    output: Buffer.from("file"),
    receipt: { checksum: artifactChecksum(Buffer.from("file")) },
    state: { syncs: 1 },
  });
});

test.each([false, true])("releases a reader when source cancellation fails: %s", async (reject) => {
  const result = await failedArtifactCancellation(reject);
  expect(result.error).toHaveProperty("code", ArtifactStorageCode.Size);
  expect(result.cancelled).toBe(1);
  expect(result.locked).toBe(false);
  expect(result.state.writes).toBe(0);
  expect(result.state.syncs).toBe(0);
});
