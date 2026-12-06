import { constants } from "node:fs";
import { type FileHandle, open } from "node:fs/promises";
import { ArtifactStorageCode, ArtifactStorageSettings } from "@titan/constants";
import { ArtifactObjectFlagsSchema, ArtifactObjectKeySchema } from "@titan/types";
import { ArtifactStorageError } from "./errors.ts";

export async function createArtifactObject(
  directory: FileHandle,
  key: unknown,
): Promise<FileHandle> {
  const path = await objectPath(directory, key);
  const flags = objectFlags() | constants.O_CREAT | constants.O_EXCL | constants.O_RDWR;
  return checkedObject(path, flags);
}

export async function openArtifactObject(directory: FileHandle, key: unknown): Promise<FileHandle> {
  const path = await objectPath(directory, key);
  return checkedObject(path, objectFlags() | constants.O_RDONLY);
}

async function objectPath(directory: FileHandle, input: unknown): Promise<string> {
  const key = ArtifactObjectKeySchema.safeParse(input);
  if (!key.success) throw new ArtifactStorageError(ArtifactStorageCode.InvalidObject);
  try {
    if (!(await directory.stat()).isDirectory())
      throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
    return `${ArtifactStorageSettings.descriptorPrefix}${directory.fd}${ArtifactStorageSettings.directoryRoot}${key.data}`;
  } catch {
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
  }
}

function objectFlags(): number {
  const checked = ArtifactObjectFlagsSchema.parse({
    nonBlock: constants.O_NONBLOCK,
    noFollow: constants.O_NOFOLLOW,
  });
  return checked.nonBlock | checked.noFollow;
}

async function checkedObject(path: string, flags: number): Promise<FileHandle> {
  try {
    return await requireRegularObject(await open(path, flags, ArtifactStorageSettings.fileMode));
  } catch {
    throw new ArtifactStorageError(ArtifactStorageCode.InvalidObject);
  }
}

async function requireRegularObject(file: FileHandle): Promise<FileHandle> {
  try {
    const state = await file.stat();
    if (!state.isFile() || state.nlink !== 1)
      throw new ArtifactStorageError(ArtifactStorageCode.InvalidObject);
    return file;
  } catch (error) {
    await file.close().catch(() => undefined);
    throw error;
  }
}
