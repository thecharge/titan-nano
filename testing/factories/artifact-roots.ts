import { spyOn } from "bun:test";
import {
  type FileHandle,
  mkdir,
  mkdtemp,
  open,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ArtifactStorageSettings } from "@titan/constants";
import {
  checkArtifactRootSeparation,
  inspectArtifactDirectory,
  openArtifactDirectory,
} from "@titan/storage";

export async function artifactRootPair(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-roots-"));
  const first = join(root, "first");
  const second = join(root, "second");
  await mkdir(join(first, "child"), { recursive: true });
  await mkdir(join(second, "child"), { recursive: true });
  await mkdir(join(root, "first-extra"));
  const paths = rootPairPaths(mode, root);
  try {
    return await usingRootPair(paths[0], paths[1], async (left, right) => {
      const before = await inspectArtifactDirectory(right);
      await moveArtifactRoot(mode, root);
      const after = await inspectArtifactDirectory(right);
      const error = await checkArtifactRootSeparation(left, right).then(
        () => null,
        (failure: unknown) => failure,
      );
      return {
        error,
        stable: JSON.stringify(before) === JSON.stringify(after),
        leftOpen: (await left.stat()).isDirectory(),
        rightOpen: (await right.stat()).isDirectory(),
      };
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function rootPairPaths(mode: string, root: string): readonly [string, string] {
  const first = join(root, "first");
  const second = join(root, "second");
  if (mode === "same") return [first, first];
  if (mode === "nested") return [first, join(first, "child")];
  if (mode === "parent") return [join(first, "child"), first];
  if (mode === "prefix") return [first, join(root, "first-extra")];
  if (mode === "cousins") return [join(first, "child"), join(second, "child")];
  return [first, second];
}

async function moveArtifactRoot(mode: string, root: string): Promise<void> {
  if (mode === "moved-nested") await rename(join(root, "second"), join(root, "first", "nested"));
  if (mode === "replaced") {
    await rename(join(root, "second"), join(root, "original"));
    await symlink(join(root, "first"), join(root, "second"));
  }
  if (mode === "deep") {
    let target = root;
    for (let index = 0; index < ArtifactStorageSettings.maximumRootParts + 2; index++)
      target = join(target, "child");
    await mkdir(target, { recursive: true });
    await rename(join(root, "second"), join(target, "moved"));
  }
}

async function usingRootPair<T>(
  leftPath: string,
  rightPath: string,
  work: (left: FileHandle, right: FileHandle) => Promise<T>,
): Promise<T> {
  const left = await openArtifactDirectory(leftPath);
  try {
    const right = await openArtifactDirectory(rightPath);
    try {
      return await work(left, right);
    } finally {
      await right.close();
    }
  } finally {
    await left.close();
  }
}

export async function invalidArtifactRootIdentity(closed: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-root-identity-"));
  await writeFile(join(root, "file"), Buffer.from("private"));
  const descriptor = await open(closed ? root : join(root, "file"), "r");
  try {
    if (closed) await descriptor.close();
    return await inspectArtifactDirectory(descriptor).then(
      () => null,
      (error: unknown) => error,
    );
  } finally {
    await descriptor.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function preciseArtifactRootIdentity(device: string, inode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-artifact-root-precision-"));
  const directory = await openArtifactDirectory(root);
  const state = Object.assign(await directory.stat({ bigint: true }), {
    dev: BigInt(device),
    ino: BigInt(inode),
  });
  const probe = spyOn(directory, "stat").mockResolvedValue(state);
  try {
    return await inspectArtifactDirectory(directory);
  } finally {
    probe.mockRestore();
    await directory.close();
    await rm(root, { recursive: true, force: true });
  }
}
