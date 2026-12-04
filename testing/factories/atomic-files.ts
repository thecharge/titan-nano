import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  realpath,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { atomicWrite } from "@titan/streams";

export async function atomicFileFixture(contents: string | Uint8Array) {
  const root = await realpath(await mkdtemp(join(tmpdir(), "titan-atomic-file-")));
  try {
    const target = join(root, "record");
    await writeFile(target, "previous");
    await atomicWrite(target, contents);
    return {
      contents: await readFile(target),
      entries: await readdir(root),
      mode: (await stat(target)).mode & 0o777,
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function atomicRefusalFixture(mode: string) {
  const root = await realpath(await mkdtemp(join(tmpdir(), "titan-atomic-refusal-")));
  try {
    const directory = join(root, "directory");
    await mkdir(directory);
    if (mode === "linked-parent") {
      await symlink(directory, join(root, "alias"));
      return await atomicWrite(join(root, "alias/record"), "next");
    }
    return await atomicWrite(join(root, "missing/record"), "next");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

export async function atomicRenameFailure(contents: string) {
  const root = await realpath(await mkdtemp(join(tmpdir(), "titan-atomic-rename-")));
  try {
    await mkdir(join(root, "record"));
    let failed = false;
    try {
      await atomicWrite(join(root, "record"), contents);
    } catch {
      failed = true;
    }
    return { failed, entries: await readdir(root) };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
