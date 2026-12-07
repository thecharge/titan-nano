import { mkdir, mkdtemp, readdir, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { StreamProbe } from "@titan/constants";
import { atomicWrite, readFileBytes, readResponseBytes } from "@titan/streams";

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
