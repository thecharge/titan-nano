import type { FileHandle } from "node:fs/promises";
import { ArtifactRootSettings, ArtifactStorageCode } from "@titan/constants";
import {
  type ArtifactDirectoryIdentity,
  type ArtifactRootCandidate,
  ArtifactRootCandidateSchema,
  type ArtifactStoredRoot,
  ArtifactStoredRootSchema,
} from "@titan/types";
import { openArtifactDirectory } from "./directories.ts";
import { ArtifactStorageError } from "./errors.ts";
import { checkArtifactRootSeparation, inspectArtifactDirectory } from "./roots.ts";

export async function checkArtifactRootRegistration(
  input: ArtifactRootCandidate,
  registered: readonly ArtifactStoredRoot[],
): Promise<ArtifactDirectoryIdentity> {
  const candidate = ArtifactRootCandidateSchema.parse(input);
  if (registered.length > ArtifactRootSettings.maximumRoots) throw invalidRoot();
  const directory = await openArtifactDirectory(candidate.location);
  try {
    for (const root of registered) await checkRegisteredRoot(directory, root);
    return await checkRootIdentity(candidate.location, await inspectArtifactDirectory(directory));
  } finally {
    await directory.close();
  }
}

async function checkRegisteredRoot(
  candidate: FileHandle,
  input: ArtifactStoredRoot,
): Promise<void> {
  const root = ArtifactStoredRootSchema.parse(input);
  const existing = await openArtifactDirectory(root.location);
  try {
    const checked = await inspectArtifactDirectory(existing);
    if (checked.device !== root.device || checked.inode !== root.inode) throw invalidRoot();
    await checkArtifactRootSeparation(candidate, existing);
  } finally {
    await existing.close();
  }
}

async function checkRootIdentity(
  location: string,
  expected: ArtifactDirectoryIdentity,
): Promise<ArtifactDirectoryIdentity> {
  const current = await openArtifactDirectory(location);
  try {
    const actual = await inspectArtifactDirectory(current);
    if (actual.device !== expected.device || actual.inode !== expected.inode) throw invalidRoot();
    return actual;
  } finally {
    await current.close();
  }
}

function invalidRoot(): ArtifactStorageError {
  return new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
}
