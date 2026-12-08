import {
  access,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { FileSettings, StreamProbe } from "@titan/constants";
import { atomicWrite, closeResponseReader, readFileBytes, readResponseBytes } from "@titan/streams";

export async function temporaryRoot(): Promise<string> {
  return realpath(await mkdtemp(join(tmpdir(), "titan-stream-survivors-")));
}

export async function removeRoot(root: string): Promise<void> {
  await rm(root, { recursive: true, force: true });
}

async function openDescriptors(): Promise<number> {
  return (await readdir("/dev/fd")).length;
}

function chunkedResponse(chunks: readonly string[]): Response {
  const encoder = new TextEncoder();
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
        controller.close();
      },
    }),
  );
}

export async function linkedParentWrite() {
  const root = await temporaryRoot();
  try {
    const directory = join(root, "directory");
    await mkdir(directory);
    await symlink(directory, join(root, "alias"));
    let error: unknown;
    try {
      await atomicWrite(join(root, "alias/record"), "next");
    } catch (caught) {
      error = caught;
    }
    return { error, written: await readdir(directory) };
  } finally {
    await removeRoot(root);
  }
}

export async function descriptorGrowth(rounds: number): Promise<number> {
  const root = await temporaryRoot();
  try {
    const before = await openDescriptors();
    for (let index = 0; index < rounds; index++) {
      await atomicWrite(join(root, "record"), "data");
    }
    return (await openDescriptors()) - before;
  } finally {
    await removeRoot(root);
  }
}

export async function sizedFile(root: string, name: string, size: number): Promise<string> {
  const file = join(root, name);
  await writeFile(file, "a".repeat(size));
  return file;
}

export async function chunkedLength(chunks: readonly string[], limit: number): Promise<number> {
  try {
    return (await readResponseBytes(chunkedResponse(chunks), limit)).byteLength;
  } catch {
    return -1;
  }
}

export async function readGrowth(file: string, rounds: number): Promise<number> {
  const before = await openDescriptors();
  for (let index = 0; index < rounds; index++) await readFileBytes(file, 8);
  return (await openDescriptors()) - before;
}

export async function probeExit(source: string, file = ""): Promise<number> {
  const child = Bun.spawn([process.execPath, StreamProbe.evaluate, source], {
    env: { ...process.env, [StreamProbe.fileVariable]: file },
    stdout: StreamProbe.ignore,
    stderr: StreamProbe.ignore,
  });
  const timer = setTimeout(() => child.kill(), StreamProbe.timeoutMilliseconds);
  const code = await child.exited;
  clearTimeout(timer);
  return code === 0 ? 0 : code === null ? StreamProbe.killedCode : code;
}

const shortReadSource = "/proc/cpuinfo";
const shortReadTolerance = 64;

async function present(path: string): Promise<boolean> {
  return access(path).then(
    () => true,
    () => false,
  );
}

export async function shortReadMatches(root: string): Promise<boolean> {
  const source = (await present(shortReadSource))
    ? shortReadSource
    : await sizedFile(root, "plain", 9);
  const actual = (await readFile(source)).byteLength;
  const bytes = (await readFileBytes(source, FileSettings.maximumBytes)).byteLength;
  return Math.abs(bytes - actual) <= shortReadTolerance;
}

export async function chunkedOutcome(chunks: readonly string[], limit: number): Promise<string> {
  try {
    return String((await readResponseBytes(chunkedResponse(chunks), limit)).byteLength);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export async function responseLimitOutcome(limit: number): Promise<string> {
  return chunkedOutcome(["a"], limit);
}

export async function fileLimitOutcome(file: string, limit: number): Promise<string> {
  try {
    return String((await readFileBytes(file, limit)).byteLength);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export async function writtenContent(root: string, name: string, text: string): Promise<string> {
  await atomicWrite(join(root, name), text);
  return readFile(join(root, name), "utf8");
}

export async function leftoverAfterFailedWrite(root: string): Promise<string[]> {
  const parent = join(root, "failed-write");
  await mkdir(join(parent, "target"), { recursive: true });
  try {
    await atomicWrite(join(parent, "target"), "data");
  } catch {
    return (await readdir(parent)).filter((name) => name.startsWith(FileSettings.temporaryPrefix));
  }
  return [FileSettings.temporaryPrefix];
}

export async function closedReader(): Promise<boolean[]> {
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    cancel() {
      cancelled = true;
    },
  });
  await closeResponseReader(stream.getReader());
  return [cancelled, stream.locked];
}
