import { createHash, type Hash } from "node:crypto";
import { ArtifactStorageCode, ArtifactStorageSettings } from "@titan/constants";
import {
  type ArtifactBytePlan,
  ArtifactBytePlanSchema,
  type ArtifactByteProgress,
  type ArtifactByteReceipt,
  type ArtifactByteSink,
} from "@titan/types";
import { ArtifactStorageError, checkTransfer } from "./errors.ts";
import { withArtifactTransfer } from "./transfer.ts";

export async function writeArtifactBytes(
  file: ArtifactByteSink,
  source: ReadableStream<Uint8Array>,
  input: unknown,
  signal: AbortSignal,
): Promise<ArtifactByteReceipt> {
  const plan = ArtifactBytePlanSchema.parse(input);
  return withArtifactTransfer(plan, signal, (active, deadline) =>
    transferBytes(file, source, plan, active, deadline),
  );
}

async function transferBytes(
  file: ArtifactByteSink,
  source: ReadableStream<Uint8Array>,
  plan: ArtifactBytePlan,
  active: AbortSignal,
  deadline: number,
): Promise<ArtifactByteReceipt> {
  const state = await file.stat();
  checkTransfer(active, deadline);
  if (!state.isFile() || state.size !== 0)
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidFile);
  const progress = { bytes: 0, emptyChunks: 0, deadline };
  const hash = createHash(ArtifactStorageSettings.checksum);
  const buffer = Buffer.alloc(plan.chunkBytes);
  const reader = source.getReader();
  const abort = () => {
    reader.cancel().catch(() => undefined);
  };
  active.addEventListener(ArtifactStorageSettings.abortEvent, abort, { once: true });
  try {
    checkTransfer(active, deadline);
    let next = await reader.read();
    while (!next.done) {
      checkTransfer(active, progress.deadline);
      checkChunk(next.value, plan, progress);
      await writeSourceChunk(file, next.value, buffer, progress, active, hash);
      next = await reader.read();
    }
    checkTransfer(active, progress.deadline);
    if (progress.bytes !== plan.bytes) throw new ArtifactStorageError(ArtifactStorageCode.Size);
    const checksum = hash.digest(ArtifactStorageSettings.encoding);
    if (checksum !== plan.checksum) throw new ArtifactStorageError(ArtifactStorageCode.Checksum);
    await file.sync();
    checkTransfer(active, progress.deadline);
    return { bytes: progress.bytes, checksum };
  } finally {
    active.removeEventListener(ArtifactStorageSettings.abortEvent, abort);
    reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

function checkChunk(
  value: Uint8Array,
  plan: ArtifactBytePlan,
  progress: ArtifactByteProgress,
): void {
  if (value.byteLength > plan.bytes - progress.bytes)
    throw new ArtifactStorageError(ArtifactStorageCode.Size);
  progress.emptyChunks = value.byteLength === 0 ? progress.emptyChunks + 1 : 0;
  if (progress.emptyChunks > ArtifactStorageSettings.maximumEmptyChunks)
    throw new ArtifactStorageError(ArtifactStorageCode.Empty);
}

async function writeSourceChunk(
  file: ArtifactByteSink,
  value: Uint8Array,
  buffer: Buffer<ArrayBuffer>,
  progress: ArtifactByteProgress,
  signal: AbortSignal,
  hash: Hash,
): Promise<void> {
  for (let offset = 0; offset < value.byteLength; offset += buffer.length) {
    checkTransfer(signal, progress.deadline);
    const end = Math.min(offset + buffer.length, value.byteLength);
    buffer.set(value.subarray(offset, end));
    const bytes = buffer.subarray(0, end - offset);
    await writeChunk(file, bytes, progress, signal);
    hash.update(bytes);
    progress.bytes += bytes.byteLength;
  }
}

async function writeChunk(
  file: ArtifactByteSink,
  bytes: Buffer<ArrayBuffer>,
  progress: ArtifactByteProgress,
  signal: AbortSignal,
): Promise<void> {
  let offset = 0;
  while (offset < bytes.byteLength) {
    checkTransfer(signal, progress.deadline);
    const result = await file.write(
      bytes,
      offset,
      bytes.byteLength - offset,
      progress.bytes + offset,
    );
    if (
      !Number.isInteger(result.bytesWritten) ||
      result.bytesWritten < 1 ||
      result.bytesWritten > bytes.byteLength - offset
    )
      throw new ArtifactStorageError(ArtifactStorageCode.Io);
    offset += result.bytesWritten;
  }
}
