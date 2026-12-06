import { constants } from "node:fs";
import { lstat, open, realpath, rename, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { FileSettings } from "@titan/constants";
import { FileMessages, SdkMessages } from "@titan/messages";

export { mapCapped } from "./parallel.ts";

export async function atomicWrite(path: string, contents: string | Uint8Array): Promise<void> {
  const size = contents instanceof Uint8Array ? contents.byteLength : Buffer.byteLength(contents);
  if (size > FileSettings.maximumBytes) throw new RangeError(FileMessages.limit);
  const bytes = contents instanceof Uint8Array ? Buffer.from(contents) : Buffer.from(contents);
  const target = resolve(path);
  const directory = dirname(target);
  if ((await realpath(directory)) !== directory) throw new RangeError(FileMessages.limit);
  const temporary = join(directory, FileSettings.temporaryPrefix + crypto.randomUUID());
  const handle = await open(
    temporary,
    constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
    FileSettings.privateMode,
  );
  try {
    await handle.writeFile(bytes);
    await handle.sync();
    await handle.close();
    await rename(temporary, target);
    await syncDirectory(directory);
  } finally {
    try {
      await handle.close();
    } finally {
      await rm(temporary, { force: true });
    }
  }
}

async function syncDirectory(directory: string): Promise<void> {
  const handle = await open(directory, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export async function readResponseBytes(
  response: Response,
  limit: number,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > FileSettings.maximumBytes)
    throw new RangeError(SdkMessages.limit);
  signal?.throwIfAborted();
  const reader = response.body?.getReader();
  if (reader === undefined) return new Uint8Array();
  const abort = () => {
    reader.cancel().catch(() => undefined);
  };
  signal?.addEventListener(FileSettings.abortEvent, abort, { once: true });
  try {
    return await collectResponse(reader, limit, signal);
  } finally {
    signal?.removeEventListener(FileSettings.abortEvent, abort);
    await closeResponseReader(reader);
  }
}

async function collectResponse(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  limit: number,
  signal?: AbortSignal,
): Promise<Uint8Array> {
  const bytes = new Uint8Array(limit);
  let offset = 0;
  let next = await reader.read();
  while (!next.done) {
    if (next.value.byteLength > limit - offset) throw new RangeError(SdkMessages.limit);
    bytes.set(next.value, offset);
    offset += next.value.byteLength;
    next = await reader.read();
  }
  signal?.throwIfAborted();
  return bytes.subarray(0, offset);
}

export async function closeResponseReader(
  reader: ReadableStreamDefaultReader<Uint8Array>,
): Promise<void> {
  try {
    await reader.cancel();
  } finally {
    reader.releaseLock();
  }
}

export async function readFileBytes(file: string, limit: number): Promise<Buffer> {
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > FileSettings.maximumBytes) {
    throw new RangeError(FileMessages.limit);
  }
  const initial = await lstat(file);
  if (!initial.isFile()) throw new RangeError(FileMessages.limit);
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const opened = await handle.stat();
    if (!opened.isFile() || initial.dev !== opened.dev || initial.ino !== opened.ino)
      throw new RangeError(FileMessages.limit);
    const bytes = Buffer.alloc(limit + 1);
    let offset = 0;
    let read = 0;
    do {
      const result = await handle.read(bytes, offset, bytes.length - offset, null);
      read = result.bytesRead;
      offset += read;
    } while (read > 0 && offset < bytes.length);
    if (offset > limit) throw new RangeError(FileMessages.limit);
    return bytes.subarray(0, offset);
  } finally {
    await handle.close();
  }
}
