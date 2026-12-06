import { type FileHandle, readlink } from "node:fs/promises";
import { posix } from "node:path";
import {
  ArtifactMountSettings,
  ArtifactStorageCode,
  ArtifactStorageSettings,
  PathPart,
  Text,
} from "@titan/constants";
import { readFileBytes } from "@titan/streams";
import {
  type ArtifactMountEntry,
  ArtifactMountEntrySchema,
  ArtifactMountPathSchema,
  type ArtifactMountPosition,
} from "@titan/types";
import { openArtifactDirectory } from "./directories.ts";
import { ArtifactStorageError } from "./errors.ts";

export function parseArtifactMounts(source: Uint8Array): ArtifactMountEntry[] {
  if (source.byteLength > ArtifactMountSettings.tableBytes) throw invalidMount();
  const lines = Buffer.from(source)
    .toString(ArtifactMountSettings.encoding)
    .trimEnd()
    .split(ArtifactMountSettings.newline);
  if (lines.length > ArtifactMountSettings.entries) throw invalidMount();
  const mounts = lines.map(mountEntry);
  if (new Set(mounts.map((mount) => mount.id)).size !== mounts.length) throw invalidMount();
  return mounts;
}

function mountEntry(line: string): ArtifactMountEntry {
  if (Buffer.byteLength(line) > ArtifactMountSettings.lineBytes) throw invalidMount();
  const [before, after, extra] = line.split(ArtifactMountSettings.separator);
  const fields = before?.split(ArtifactMountSettings.space) ?? [];
  if (
    extra !== undefined ||
    !after ||
    after.split(ArtifactMountSettings.space).length !== 3 ||
    fields.length < 6
  )
    throw invalidMount();
  const decoded = ArtifactMountEntrySchema.safeParse({
    id: fields[0],
    device: fields[2],
    root: decodeMountPath(fields[3] ?? Text.empty),
    point: decodeMountPath(fields[4] ?? Text.empty),
  });
  if (!decoded.success || !ArtifactMountSettings.integer.test(fields[1] ?? Text.empty))
    throw invalidMount();
  return decoded.data;
}

function decodeMountPath(value: string): string {
  return value.replace(ArtifactMountSettings.escaped, (_match, digits: string) => {
    const key = digits as keyof typeof ArtifactMountSettings.escapes;
    return ArtifactMountSettings.escapes[key];
  });
}

export function artifactMountPosition(
  mount: ArtifactMountEntry,
  path: string,
): ArtifactMountPosition {
  const checked = ArtifactMountEntrySchema.parse(mount);
  const relative = posix.relative(checked.point, ArtifactMountPathSchema.parse(path));
  if (
    !posix.isAbsolute(path) ||
    relative === PathPart.Parent ||
    relative.startsWith(PathPart.ParentPrefix)
  )
    throw invalidMount();
  return {
    device: checked.device,
    location: posix.join(ArtifactMountPathSchema.parse(checked.root), relative),
  };
}

export function artifactMountsOverlap(
  left: ArtifactMountPosition,
  right: ArtifactMountPosition,
): boolean {
  if (left.device !== right.device) return false;
  return (
    containsMount(left.location, right.location) || containsMount(right.location, left.location)
  );
}

function containsMount(parent: string, child: string): boolean {
  return (
    parent === child ||
    child.startsWith(
      parent.endsWith(ArtifactStorageSettings.directoryRoot)
        ? parent
        : `${parent}${ArtifactStorageSettings.directoryRoot}`,
    )
  );
}

export function findArtifactMount(descriptor: Uint8Array, source: Uint8Array): ArtifactMountEntry {
  if (descriptor.byteLength > ArtifactMountSettings.descriptorBytes) throw invalidMount();
  const ids = [
    ...Buffer.from(descriptor)
      .toString(ArtifactMountSettings.encoding)
      .matchAll(ArtifactMountSettings.mountId),
  ];
  if (ids.length !== 1) throw invalidMount();
  const mount = parseArtifactMounts(source).find((entry) => entry.id === ids[0]?.[1]);
  if (!mount) throw invalidMount();
  return mount;
}

export async function inspectArtifactMount(directory: FileHandle): Promise<ArtifactMountPosition> {
  try {
    const descriptor = await readFileBytes(
      ArtifactMountSettings.descriptor + directory.fd,
      ArtifactMountSettings.descriptorBytes,
    );
    const mount = findArtifactMount(
      descriptor,
      await readFileBytes(ArtifactMountSettings.table, ArtifactMountSettings.tableBytes),
    );
    const path = await readlink(ArtifactStorageSettings.descriptorPrefix + directory.fd);
    await checkDirectoryPath(directory, path);
    return artifactMountPosition(mount, path);
  } catch {
    throw invalidMount();
  }
}

async function checkDirectoryPath(directory: FileHandle, path: string): Promise<void> {
  const reopened = await openArtifactDirectory(path);
  try {
    const expected = await directory.stat({ bigint: true });
    const actual = await reopened.stat({ bigint: true });
    if (!expected.isDirectory() || expected.dev !== actual.dev || expected.ino !== actual.ino)
      throw invalidMount();
  } finally {
    await reopened.close();
  }
}

function invalidMount(): ArtifactStorageError {
  return new ArtifactStorageError(ArtifactStorageCode.InvalidRoot);
}
