import { createHash } from "node:crypto";
import { ArtifactStorageCode, ArtifactStorageSettings } from "@titan/constants";
import {
  ArtifactBytePlanSchema,
  type ArtifactByteReceipt,
  type ArtifactByteSource,
} from "@titan/types";
import { ArtifactStorageError, checkTransfer } from "./errors.ts";
import { withArtifactTransfer } from "./transfer.ts";

export async function inspectArtifactBytes(
  file: ArtifactByteSource,
  input: unknown,
  signal: AbortSignal,
): Promise<ArtifactByteReceipt> {
  const plan = ArtifactBytePlanSchema.parse(input);
  return withArtifactTransfer(plan, signal, async (active, deadline) => {
    await checkStoredFile(file, plan.bytes);
    const buffer = Buffer.alloc(plan.chunkBytes);
    const hash = createHash(ArtifactStorageSettings.checksum);
    let bytes = 0;
    let count = await readChunk(file, buffer, bytes, active, deadline);
    while (count > 0) {
      if (count > plan.bytes - bytes) throw new ArtifactStorageError(ArtifactStorageCode.Size);
      hash.update(buffer.subarray(0, count));
      bytes += count;
      count = await readChunk(file, buffer, bytes, active, deadline);
    }
    if (bytes !== plan.bytes) throw new ArtifactStorageError(ArtifactStorageCode.Size);
    const checksum = hash.digest(ArtifactStorageSettings.encoding);
    if (checksum !== plan.checksum) throw new ArtifactStorageError(ArtifactStorageCode.Checksum);
    await checkStoredFile(file, bytes);
    checkTransfer(active, deadline);
    return { bytes, checksum };
  });
}

async function checkStoredFile(file: ArtifactByteSource, bytes: number): Promise<void> {
  const state = await file.stat();
  if (!state.isFile()) throw new ArtifactStorageError(ArtifactStorageCode.InvalidFile);
  if (state.size !== bytes) throw new ArtifactStorageError(ArtifactStorageCode.Size);
}

async function readChunk(
  file: ArtifactByteSource,
  buffer: Buffer<ArrayBuffer>,
  position: number,
  signal: AbortSignal,
  deadline: number,
): Promise<number> {
  checkTransfer(signal, deadline);
  const { bytesRead } = await file.read(buffer, 0, buffer.length, position);
  checkTransfer(signal, deadline);
  if (!Number.isInteger(bytesRead) || bytesRead < 0 || bytesRead > buffer.length)
    throw new ArtifactStorageError(ArtifactStorageCode.Io);
  return bytesRead;
}
