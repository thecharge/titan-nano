import { expect, test } from "bun:test";
import { ArtifactStorageCode } from "@titan/constants";
import { artifactChecksum, inspectSavedArtifact } from "../../factories/artifact-bytes.ts";

test.each(["file", "a🙂file", ""])("checks stored file bytes: %j", async (text) => {
  await expect(inspectSavedArtifact(text, "valid")).resolves.toEqual({
    bytes: Buffer.byteLength(text),
    checksum: artifactChecksum(Buffer.from(text)),
  });
});

test.each([
  { mode: "changed", code: ArtifactStorageCode.Checksum },
  { mode: "truncated", code: ArtifactStorageCode.Size },
  { mode: "closed", code: ArtifactStorageCode.Io },
])("refuses unavailable or changed stored bytes: %j", async ({ mode, code }) => {
  await expect(inspectSavedArtifact("file", mode)).rejects.toMatchObject({ code });
});
