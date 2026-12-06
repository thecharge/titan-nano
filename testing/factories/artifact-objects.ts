import { createHash, randomUUID } from "node:crypto";
import {
  link,
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createArtifactObject,
  inspectArtifactBytes,
  openArtifactDirectory,
  openArtifactObject,
  writeArtifactBytes,
} from "@titan/storage";

export async function savedArtifactObject(replace: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-object-"));
  const selected = join(root, "selected");
  const outside = join(root, "outside");
  await mkdir(selected);
  await mkdir(outside);
  const key = randomUUID();
  const directory = await openArtifactDirectory(selected);
  try {
    if (replace) {
      await rename(selected, join(root, "original"));
      await symlink(outside, selected);
    }
    const file = await createArtifactObject(directory, key);
    const bytes = Buffer.from("checked file");
    const plan = {
      bytes: bytes.length,
      checksum: createHash("sha256").update(bytes).digest("hex"),
    };
    try {
      await writeArtifactBytes(
        file,
        new ReadableStream({
          start(controller) {
            controller.enqueue(bytes);
            controller.close();
          },
        }),
        plan,
        new AbortController().signal,
      );
    } finally {
      await file.close();
    }
    const reopened = await openArtifactObject(directory, key);
    try {
      const state = await reopened.stat();
      const saved = Buffer.alloc(bytes.length);
      await reopened.read(saved, 0, saved.length, 0);
      const inspected = await inspectArtifactBytes(reopened, plan, new AbortController().signal);
      const writable = await reopened.write(Buffer.from("changed")).then(
        () => true,
        () => false,
      );
      return {
        bytes: saved,
        mode: state.mode & 0o777,
        links: state.nlink,
        key,
        inspected,
        writable,
        outside: await readdir(outside),
      };
    } finally {
      await reopened.close();
    }
  } finally {
    await directory.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function refusedArtifactObject(mode: string, create: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-object-refusal-"));
  const outside = join(root, "private");
  const selected = join(root, "selected");
  await mkdir(selected);
  await writeFile(outside, Buffer.from("private"));
  const key = randomUUID();
  const target = join(selected, key);
  await plantArtifactObject(mode, outside, target);
  const directory = await openArtifactDirectory(selected);
  try {
    const attempt = create ? createArtifactObject : openArtifactObject;
    const error = await attempt(directory, mode === "traversal" ? "../private" : key).then(
      async (file) => {
        await file.close();
        return null;
      },
      (error: unknown) => error,
    );
    return { error, privateBytes: await readFile(outside) };
  } finally {
    await directory.close();
    await rm(root, { recursive: true, force: true });
  }
}

async function plantArtifactObject(mode: string, outside: string, target: string) {
  if (mode === "symlink") await symlink(outside, target);
  if (mode === "hard-link") await link(outside, target);
  if (mode === "directory") await mkdir(target);
  if (mode === "existing") await writeFile(target, Buffer.from("original"));
}

export async function invalidArtifactRoot(closed: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-object-invalid-root-"));
  const path = join(root, "file");
  await writeFile(path, Buffer.alloc(0));
  const file = await open(path);
  if (closed) await file.close();
  try {
    return await createArtifactObject(file, randomUUID()).catch((error: unknown) => error);
  } finally {
    if (!closed) await file.close();
    await rm(root, { recursive: true, force: true });
  }
}
