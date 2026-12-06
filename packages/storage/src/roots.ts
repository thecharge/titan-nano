import type { FileHandle } from "node:fs/promises";
import { ArtifactStorageCode } from "@titan/constants";
import { type ArtifactDirectoryIdentity, ArtifactDirectoryIdentitySchema } from "@titan/types";
import { ArtifactStorageError } from "./errors.ts";
import { artifactMountsOverlap, inspectArtifactMount } from "./mounts.ts";

export async function inspectArtifactDirectory(
  directory: FileHandle,
): Promise<ArtifactDirectoryIdentity> {
  try {
    const state = await directory.stat({ bigint: true });
    if (!state.isDirectory()) throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
    return ArtifactDirectoryIdentitySchema.parse({
      device: state.dev.toString(),
      inode: state.ino.toString(),
    });
  } catch {
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
  }
}

export async function checkArtifactRootSeparation(
  left: FileHandle,
  right: FileHandle,
): Promise<void> {
  await inspectArtifactDirectory(left);
  await inspectArtifactDirectory(right);
  if (artifactMountsOverlap(await inspectArtifactMount(left), await inspectArtifactMount(right)))
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
}
