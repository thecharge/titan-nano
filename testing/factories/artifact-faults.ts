import { spyOn } from "bun:test";
import * as filesystem from "node:fs/promises";
import { link, mkdir, mkdtemp, open, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inspectArtifactBytes, openArtifactDirectory, openArtifactObject } from "@titan/storage";
import type { ArtifactByteSource } from "@titan/types";
import { artifactChecksum } from "./artifact-bytes.ts";

export async function boundedArtifactRead(count: number) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-read-fault-"));
  const file = await open(join(root, "file"), "wx+");
  const bytes = Buffer.from("file");
  const source: ArtifactByteSource = {
    stat: () => file.stat(),
    read: async (buffer, offset, length, position) => {
      if (Number.isInteger(count) && count > 0 && count <= length)
        return file.read(buffer, offset, count, position);
      return { bytesRead: count };
    },
  };
  try {
    await file.writeFile(bytes);
    return await inspectArtifactBytes(
      source,
      { bytes: bytes.length, checksum: artifactChecksum(bytes), chunkBytes: 2 },
      new AbortController().signal,
    ).catch((error: unknown) => error);
  } finally {
    await file.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function failedArtifactDirectoryClose(both: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-close-fault-"));
  const original = filesystem.open;
  const state = { opened: 0, parentClosed: false, childClosed: false, parentCalls: 0 };
  const probe = spyOn(filesystem, "open").mockImplementation(async (path, flags, permissions) => {
    const file = await original(path, flags, permissions);
    const index = state.opened++;
    const close = file.close.bind(file);
    file.close = async () => {
      await close();
      if (index === 0) {
        state.parentClosed = true;
        state.parentCalls++;
        if (both || state.parentCalls === 1) throw new Error("/private/parent-close");
      }
      if (index === 1) {
        state.childClosed = true;
        if (both) throw new Error("/private/child-close");
      }
    };
    return file;
  });
  try {
    const error = await openArtifactDirectory(root).catch((error: unknown) => error);
    return { error, state };
  } finally {
    probe.mockRestore();
    await rm(root, { recursive: true, force: true });
  }
}

export async function failedArtifactObjectClose(directoryEntry: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-object-close-fault-"));
  const folder = join(root, "objects");
  const target = join(root, "private");
  await mkdir(folder);
  await writeFile(target, Buffer.from("private"));
  const key = crypto.randomUUID();
  if (directoryEntry) await mkdir(join(folder, key));
  else await link(target, join(folder, key));
  const directory = await openArtifactDirectory(folder);
  const original = filesystem.open;
  let closed = false;
  const probe = spyOn(filesystem, "open").mockImplementation(async (path, flags, permissions) => {
    const file = await original(path, flags, permissions);
    const close = file.close.bind(file);
    file.close = async () => {
      await close();
      closed = true;
      throw new Error("/private/object-close");
    };
    return file;
  });
  try {
    const error = await openArtifactObject(directory, key).catch((error: unknown) => error);
    return { error, closed };
  } finally {
    probe.mockRestore();
    await directory.close();
    await rm(root, { recursive: true, force: true });
  }
}
