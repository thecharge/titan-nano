import { constants } from "node:fs";
import { type FileHandle, open } from "node:fs/promises";
import { ArtifactStorageCode, ArtifactStorageSettings } from "@titan/constants";
import { ArtifactDirectoryFlagsSchema, ArtifactLocalRootSchema } from "@titan/types";
import { ArtifactStorageError } from "./errors.ts";

export async function openArtifactDirectory(input: unknown): Promise<FileHandle> {
  const path = ArtifactLocalRootSchema.parse(input);
  const flags = directoryFlags();
  let directory = await checkedDirectory(ArtifactStorageSettings.directoryRoot, flags);
  try {
    const parts = path.split(ArtifactStorageSettings.directoryRoot).slice(1);
    for (const part of parts) directory = await descendDirectory(directory, part, flags);
    return directory;
  } catch {
    await directory.close().catch(() => undefined);
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
  }
}

async function descendDirectory(
  directory: FileHandle,
  part: string,
  flags: number,
): Promise<FileHandle> {
  const next = await checkedDirectory(
    `${ArtifactStorageSettings.descriptorPrefix}${directory.fd}${ArtifactStorageSettings.directoryRoot}${part}`,
    flags,
  );
  try {
    await directory.close();
    return next;
  } catch (error) {
    await next.close().catch(() => undefined);
    throw error;
  }
}

async function checkedDirectory(path: string, flags: number): Promise<FileHandle> {
  try {
    return await open(path, flags);
  } catch {
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
  }
}

function directoryFlags(): number {
  const checked = ArtifactDirectoryFlagsSchema.parse({
    directory: constants.O_DIRECTORY,
    noFollow: constants.O_NOFOLLOW,
  });
  return constants.O_RDONLY | checked.directory | checked.noFollow;
}
