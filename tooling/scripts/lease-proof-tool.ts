import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { lstat, opendir } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { leaseProofEnvironment } from "@titan/config";
import { LeaseProof, Lifecycle, Text } from "@titan/constants";
import { LeaseProofMessages } from "@titan/messages";
import { readResponseBytes } from "@titan/streams";
import { type LeaseToolFiles, LeaseToolFilesSchema, type LeaseToolWalk } from "@titan/types";

export function leaseHash(bytes: string | Uint8Array): string {
  return createHash(Text.sha256).update(bytes).digest(Text.hex);
}

async function fileHash(path: string, state: LeaseToolWalk): Promise<string> {
  const hash = createHash(Text.sha256);
  let bytes = 0;
  for await (const chunk of createReadStream(path)) {
    bytes += chunk.length;
    state.bytes += chunk.length;
    if (bytes > LeaseProof.toolFileBytes || state.bytes > LeaseProof.toolTotalBytes)
      throw new Error(LeaseProofMessages.toolChanged);
    hash.update(chunk);
  }
  return hash.digest(Text.hex);
}

async function toolFiles(
  root: string,
  directory: string,
  files: LeaseToolFiles,
  state: LeaseToolWalk,
  depth = 0,
): Promise<void> {
  state.directories += 1;
  if (depth > LeaseProof.toolDepth || state.directories > LeaseProof.toolDirectories)
    throw new Error(LeaseProofMessages.toolChanged);
  for await (const entry of await opendir(directory)) {
    state.entries += 1;
    if (state.entries > LeaseProof.toolFiles + LeaseProof.toolDirectories)
      throw new Error(LeaseProofMessages.toolChanged);
    const path = join(directory, entry.name);
    if (entry.isDirectory()) await toolFiles(root, path, files, state, depth + 1);
    else if (entry.isFile()) {
      files.push([relative(root, path), await fileHash(path, state)]);
    } else throw new Error(LeaseProofMessages.toolChanged);
    if (files.length > LeaseProof.toolFiles) throw new Error(LeaseProofMessages.toolChanged);
  }
}

export async function checkedLeaseToolchain(directory: string): Promise<string> {
  const root = resolve(directory);
  const state = await lstat(root);
  if (!state.isDirectory() || state.isSymbolicLink())
    throw new Error(LeaseProofMessages.toolChanged);
  const files: LeaseToolFiles = [];
  await toolFiles(root, root, files, { entries: 0, directories: 0, bytes: 0 });
  if (!files.length) throw new Error(LeaseProofMessages.toolChanged);
  files.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  if (leaseHash(JSON.stringify(LeaseToolFilesSchema.parse(files))) !== LeaseProof.toolManifest)
    throw new Error(LeaseProofMessages.toolChanged);
  return join(root, LeaseProof.executable);
}

export async function executeLeaseProof(
  binary: string,
  file: string,
  command: typeof LeaseProof.audit | typeof LeaseProof.verify,
) {
  const args =
    command === LeaseProof.audit
      ? LeaseProof.auditArguments
      : [...LeaseProof.arguments, LeaseProof.counterexampleArgument];
  const child = Bun.spawn([binary, command, file, ...args], {
    env: leaseProofEnvironment(),
    stdout: Lifecycle.pipe,
    stderr: Lifecycle.ignored,
    timeout: LeaseProof.timeoutMs,
  });
  try {
    const output = new TextDecoder().decode(
      await readResponseBytes(new Response(child.stdout), LeaseProof.outputBytes),
    );
    const code = await child.exited;
    if (child.signalCode) throw new Error(LeaseProofMessages.checkFailed);
    return { code, output };
  } finally {
    child.kill();
    await child.exited;
  }
}
