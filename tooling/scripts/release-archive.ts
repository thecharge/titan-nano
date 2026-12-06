import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { HookConfigArgument, HookFile, HookSecretCommand, ReleaseSettings } from "@titan/constants";
import { ReleaseMessages } from "@titan/messages";
import { readFileBytes } from "@titan/streams";
import { PortableDocumentationSchema, ReleaseManifestSchema } from "@titan/types";
import { packageOutput } from "./package-output.ts";

export function releaseArchiveFiles(names: readonly string[], types: readonly string[]): string[] {
  if (names.length !== types.length || names.length > ReleaseSettings.files.length + 1)
    throw new Error(ReleaseMessages.invalid);
  const found = new Set<string>();
  for (const [index, name] of names.entries()) {
    const kind = types[index]?.[0];
    if (name === ReleaseSettings.prefix && kind === ReleaseSettings.directory) continue;
    if (
      kind !== ReleaseSettings.regular ||
      !ReleaseSettings.files.some((allowed) => allowed === name) ||
      found.has(name)
    )
      throw new Error(ReleaseMessages.invalid);
    found.add(name);
  }
  if (found.size !== ReleaseSettings.files.length) throw new Error(ReleaseMessages.invalid);
  return [...found];
}

async function tarOutput(archive: string, operation: readonly string[], entry?: string) {
  const command = [ReleaseSettings.tar, ...operation, archive];
  if (entry !== undefined) command.push(entry);
  return packageOutput(command, tmpdir(), {
    maximum_bytes:
      entry === undefined ? ReleaseSettings.maximumListingBytes : ReleaseSettings.maximumBytes,
  });
}

export async function verifyServerArchive(archive: string, root: string): Promise<void> {
  await readServerArchive(archive, root);
}

export async function readServerArchive(
  archive: string,
  root: string,
): Promise<ReadonlyMap<string, Buffer>> {
  const source = await readFileBytes(archive, ReleaseSettings.maximumBytes);
  const stage = await mkdtemp(join(tmpdir(), ReleaseSettings.scanPrefix));
  try {
    const snapshot = join(stage, ReleaseSettings.archive);
    await writeFile(snapshot, source, { mode: HookFile.PrivateMode });
    const names = (await tarOutput(snapshot, ReleaseSettings.list))
      .toString()
      .trimEnd()
      .split(ReleaseSettings.newline);
    const types = (await tarOutput(snapshot, ReleaseSettings.types))
      .toString()
      .trimEnd()
      .split(ReleaseSettings.newline);
    const files = releaseArchiveFiles(names, types);
    const { paths, contents } = await extractArchive(snapshot, stage, files);
    ReleaseManifestSchema.parse(
      JSON.parse(
        (
          await readFileBytes(
            join(stage, ReleaseSettings.manifest),
            ReleaseSettings.maximumListingBytes,
          )
        ).toString(),
      ),
    );
    PortableDocumentationSchema.parse(
      JSON.parse(contents.get(ReleaseSettings.documentation)?.toString() ?? ReleaseSettings.empty),
    );
    await packageOutput(
      [...HookSecretCommand, HookConfigArgument.Secrets, resolve(root, HookFile.Secrets), ...paths],
      root,
    );
    return contents;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
}

async function extractArchive(snapshot: string, stage: string, files: readonly string[]) {
  let remaining = ReleaseSettings.maximumUnpackedBytes;
  const paths: string[] = [];
  const contents = new Map<string, Buffer>();
  for (const file of files) {
    const bytes = await tarOutput(snapshot, ReleaseSettings.read, file);
    remaining -= bytes.byteLength;
    if (remaining < 0) throw new Error(ReleaseMessages.invalid);
    const target = join(stage, basename(file));
    await writeFile(target, bytes, { mode: HookFile.PrivateMode });
    paths.push(target);
    contents.set(basename(file), bytes);
  }
  return { paths, contents };
}
