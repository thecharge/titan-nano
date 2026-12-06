import { createHash } from "node:crypto";
import { mkdtemp, open, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ArtifactStorageSettings } from "@titan/constants";
import { inspectArtifactBytes, writeArtifactBytes } from "@titan/storage";
import type { ArtifactByteSink } from "@titan/types";

export function artifactChecksum(bytes: Uint8Array): string {
  return createHash(ArtifactStorageSettings.checksum)
    .update(bytes)
    .digest(ArtifactStorageSettings.encoding);
}

function artifactStream(chunks: readonly Uint8Array[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(chunk);
      controller.close();
    },
  });
}

export async function savedArtifact(text: string, maximumWrite: number) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-bytes-"));
  const path = join(root, "pending");
  const file = await open(path, "wx+");
  const bytes = Buffer.from(text);
  let writes = 0;
  const sink: ArtifactByteSink = {
    stat: () => file.stat(),
    sync: () => file.sync(),
    write: async (value, offset, length, position) => {
      writes += 1;
      return file.write(value, offset, Math.min(length, maximumWrite), position);
    },
  };
  const source = artifactStream([bytes.subarray(0, 1), bytes.subarray(1)]);
  try {
    const receipt = await writeArtifactBytes(
      sink,
      source,
      { bytes: bytes.length, checksum: artifactChecksum(bytes), chunkBytes: 2 },
      new AbortController().signal,
    );
    const stored = await inspectArtifactBytes(file, receipt, new AbortController().signal);
    return { receipt, stored, bytes: await readFile(path), writes, locked: source.locked };
  } finally {
    await file.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function inspectSavedArtifact(text: string, mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-inspect-"));
  const file = await open(join(root, "pending"), "wx+");
  const bytes = Buffer.from(text);
  const plan = { bytes: bytes.length, checksum: artifactChecksum(bytes), chunkBytes: 2 };
  try {
    await file.writeFile(bytes);
    if (mode === "changed") await file.write(Buffer.alloc(bytes.length), 0, bytes.length, 0);
    if (mode === "truncated") await file.truncate(0);
    if (mode === "closed") await file.close();
    return await inspectArtifactBytes(file, plan, new AbortController().signal);
  } finally {
    await file.close();
    await rm(root, { recursive: true, force: true });
  }
}

function artifactSink() {
  const output = Buffer.alloc(64);
  const state = { writes: 0, syncs: 0, size: 0 };
  const sink: ArtifactByteSink = {
    stat: async () => ({ size: state.size, isFile: () => true }),
    sync: async () => {
      state.syncs += 1;
    },
    write: async (bytes, offset, length, position) => {
      state.writes += 1;
      output.set(bytes.subarray(offset, offset + length), position);
      state.size += length;
      return { bytesWritten: length };
    },
  };
  return { sink, output, state };
}

export async function rejectedArtifact(mode: string) {
  const fixture = artifactSink();
  const bytes = Buffer.from("file");
  const plan = { bytes: bytes.length, checksum: artifactChecksum(bytes), chunkBytes: 4 };
  let chunks = [bytes];
  if (mode === "short") plan.bytes += 1;
  if (mode === "long") plan.bytes -= 1;
  if (mode === "empty-declaration") plan.bytes = 0;
  if (mode === "checksum") plan.checksum = artifactChecksum(Buffer.from("else"));
  if (mode === "empty")
    chunks = Array.from({ length: ArtifactStorageSettings.maximumEmptyChunks + 1 }, () =>
      Buffer.alloc(0),
    );
  if (mode === "existing") fixture.state.size = 1;
  if (mode === "directory") fixture.sink.stat = async () => ({ size: 0, isFile: () => false });
  if (mode === "zero-write") fixture.sink.write = async () => ({ bytesWritten: 0 });
  if (mode === "over-write") fixture.sink.write = async () => ({ bytesWritten: 5 });
  if (mode === "stat-error")
    fixture.sink.stat = async () => Promise.reject(new Error("/private/stat"));
  if (mode === "write-error")
    fixture.sink.write = async () => Promise.reject(new Error("/private/write"));
  if (mode === "sync-error")
    fixture.sink.sync = async () => Promise.reject(new Error("/private/sync"));
  const source = artifactStream(chunks);
  try {
    await writeArtifactBytes(fixture.sink, source, plan, new AbortController().signal);
    throw new Error("An invalid artifact was accepted.");
  } catch (error) {
    return { error, locked: source.locked, state: fixture.state };
  }
}

export async function interruptedArtifact(mode: string) {
  const fixture = artifactSink();
  const controller = new AbortController();
  let cancelled = 0;
  const source = new ReadableStream<Uint8Array>(
    {
      pull() {
        if (mode === "during-read" || mode === "cancel-rejection") controller.abort();
      },
      cancel() {
        cancelled += 1;
        if (mode === "cancel-rejection" || mode === "deadline-rejection")
          return Promise.reject(new Error("/private/cancel"));
      },
    },
    { highWaterMark: 0 },
  );
  if (mode === "before-start") controller.abort();
  const plan = { bytes: 0, checksum: artifactChecksum(Buffer.alloc(0)), timeoutMs: 20 };
  try {
    await writeArtifactBytes(fixture.sink, source, plan, controller.signal);
    throw new Error("An interrupted artifact was accepted.");
  } catch (error) {
    return { error, cancelled, locked: source.locked, state: fixture.state };
  }
}

export async function changedSourceArtifact(mutate: boolean) {
  const fixture = artifactSink();
  const original = fixture.sink.write;
  const bytes = Buffer.from("file");
  const checksum = artifactChecksum(bytes);
  fixture.sink.write = async (...args) => {
    if (mutate) bytes.fill(0);
    return original(...args);
  };
  const source = artifactStream([bytes]);
  const receipt = await writeArtifactBytes(
    fixture.sink,
    source,
    { bytes: bytes.length, checksum },
    new AbortController().signal,
  );
  return { receipt, output: fixture.output.subarray(0, bytes.length), state: fixture.state };
}

export async function failedArtifactCancellation(reject: boolean) {
  const fixture = artifactSink();
  let cancelled = 0;
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(Buffer.from("file"));
    },
    cancel() {
      cancelled += 1;
      if (reject) return Promise.reject(new Error("/private/cancel"));
      return new Promise<void>(() => undefined);
    },
  });
  try {
    await writeArtifactBytes(
      fixture.sink,
      source,
      { bytes: 0, checksum: artifactChecksum(Buffer.alloc(0)), timeoutMs: 20 },
      new AbortController().signal,
    );
    throw new Error("An oversized artifact was accepted.");
  } catch (error) {
    return { error, cancelled, locked: source.locked, state: fixture.state };
  }
}
