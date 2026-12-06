import { createHash } from "node:crypto";
import type { FileHandle } from "node:fs/promises";
import { ArtifactStorageCode, ArtifactTransferLimits, Text } from "@titan/constants";
import type { ArtifactRangeRead } from "@titan/types";
import { ArtifactStorageError } from "./errors.ts";
import { openArtifactObject } from "./objects.ts";

export async function readArtifactRange(
  directory: FileHandle,
  key: unknown,
  start: number,
  end: number | null,
  ifNoneMatch: string | null,
): Promise<ArtifactRangeRead> {
  const file = await openArtifactObject(directory, key);
  try {
    const info = await file.stat();
    const totalBytes = info.size;
    const content = Buffer.alloc(totalBytes);
    if (totalBytes > 0) await file.read(content, 0, totalBytes, 0);
    const checksum = createHash(Text.sha256).update(content).digest(Text.hex);
    if (ifNoneMatch !== null && ifNoneMatch === checksum) {
      return {
        notModified: true,
        start: 0,
        end: 0,
        totalBytes,
        checksum,
        dataBase64: Text.empty,
      };
    }
    const last = end === null ? Math.max(0, totalBytes - 1) : Math.min(end, totalBytes - 1);
    if (totalBytes > 0 && (start < 0 || start >= totalBytes || last < start))
      throw new ArtifactStorageError(ArtifactStorageCode.Size);
    const slice = totalBytes === 0 ? Buffer.alloc(0) : content.subarray(start, last + 1);
    return {
      notModified: false,
      start: totalBytes === 0 ? 0 : start,
      end: totalBytes === 0 ? 0 : last,
      totalBytes,
      checksum,
      dataBase64: slice.toString(ArtifactTransferLimits.base64),
    };
  } finally {
    await file.close();
  }
}
