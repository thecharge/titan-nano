import { spyOn } from "bun:test";
import { mkdir, mkdtemp, open, rename, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { ArtifactMountSettings } from "@titan/constants";
import {
  ArtifactStorageError,
  checkArtifactRootSeparation,
  inspectArtifactMount,
  openArtifactDirectory,
} from "@titan/storage";

import * as streams from "@titan/streams";
import { readResponseBytes } from "@titan/streams";

export function artifactMountLine(id = "1", root = "/", point = "/", device = "8:1") {
  return `${id} 0 ${device} ${root} ${point} rw shared:1 - ext4 /dev/test rw\n`;
}

export const mountParsingCases = [
  { source: artifactMountLine(), root: "/", point: "/" },
  {
    source: artifactMountLine("1", "/files\\040with\\040space", "/mnt/日本"),
    root: "/files with space",
    point: "/mnt/日本",
  },
  { source: artifactMountLine("1", "net:[1]", "/network"), root: "net:[1]", point: "/network" },
];

export const invalidMountSources = [
  "",
  "1 0 8:1 / / rw",
  "x 0 8:1 / / rw - ext4 /dev/test rw",
  "1 bad 8:1 / / rw - ext4 /dev/test rw",
  "1 0 bad / / rw - ext4 /dev/test rw",
  "1 0 8:1 / relative rw - ext4 /dev/test rw",
  "1 0 8:1 / / rw - ext4 /dev/test rw - more",
  "1 0 8:1 / / rw - ext4 rw",
  artifactMountLine() + artifactMountLine(),
  artifactMountLine("1", "/", "/bad\\134folder"),
];

export function artifactMountTable(count: number) {
  return Buffer.from(
    Array.from({ length: count }, (_value, index) => artifactMountLine(String(index + 1))).join(""),
  );
}

export function artifactMountLongLine(bytes: number) {
  const base = artifactMountLine().trimEnd();
  return Buffer.from(base + "x".repeat(bytes - Buffer.byteLength(base)));
}

export async function actualArtifactMount(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-mount-"));
  const folder = join(root, "files with space");
  await mkdir(folder);
  await writeFile(join(root, "file"), Buffer.from("private"));
  const directory =
    mode === "file" ? await open(join(root, "file"), "r") : await openArtifactDirectory(folder);
  try {
    if (mode === "closed") await directory.close();
    if (mode === "deleted") await rm(folder, { recursive: true });
    if (mode === "renamed") await rename(folder, join(root, "renamed"));
    const result = await inspectArtifactMount(directory).then(
      (value) => value,
      (error: unknown) => error,
    );
    return {
      result,
      name: mode === "renamed" ? "renamed" : basename(folder),
      open: directory.fd >= 0,
    };
  } finally {
    await directory.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function changedArtifactMountIdentity(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-mount-identity-"));
  const directory = await openArtifactDirectory(root);
  const actual = await directory.stat({ bigint: true });
  const state = Object.assign(actual, {
    dev: mode === "device" ? actual.dev + 1n : actual.dev,
    ino: mode === "inode" ? actual.ino + 1n : actual.ino,
    isDirectory: () => mode !== "file",
  });
  const probe = spyOn(directory, "stat").mockResolvedValue(state);
  try {
    return await inspectArtifactMount(directory).then(
      (value) => value,
      (error: unknown) => error,
    );
  } finally {
    probe.mockRestore();
    await directory.close();
    await rm(root, { recursive: true, force: true });
  }
}

export async function mountedArtifactRoots(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-mount-namespace-"));
  const child = Bun.spawn(
    [
      "unshare",
      "--user",
      "--map-root-user",
      "--mount",
      "--net",
      "--",
      process.execPath,
      import.meta.filename,
      root,
      mode,
    ],
    {
      stdout: "pipe",
      stderr: "pipe",
      timeout: 5000,
    },
  );
  try {
    const output = new TextDecoder().decode(
      await readResponseBytes(new Response(child.stdout), 16384),
    );
    const errors = new TextDecoder().decode(
      await readResponseBytes(new Response(child.stderr), 16384),
    );
    const exit = await child.exited;
    if (exit !== 0 || child.signalCode)
      throw new Error(`The isolated mount fixture failed: ${errors}`);
    return output.trim();
  } finally {
    child.kill();
    await child.exited;
    await rm(root, { recursive: true, force: true });
  }
}

async function mountChild(root: string, mode: string) {
  const first = join(root, "first");
  const child = join(first, "child");
  const sibling = join(first, mode === "prefix" ? "child-extra" : "second");
  const alias = join(root, "alias");
  await mkdir(child, { recursive: true });
  await mkdir(sibling);
  await mkdir(alias);
  const source = child;
  const mounted = Bun.spawn(["mount", "--bind", source, alias], {
    stdout: "ignore",
    stderr: "inherit",
  });
  if ((await mounted.exited) !== 0) throw new Error("The isolated bind mount failed.");
  const leftPath = ["siblings", "prefix"].includes(mode) ? sibling : first;
  const rightPath = alias;
  const left = await openArtifactDirectory(mode === "reverse" ? rightPath : leftPath);
  try {
    const right = await openArtifactDirectory(mode === "reverse" ? leftPath : rightPath);
    try {
      const code = await checkArtifactRootSeparation(left, right).then(
        () => "separate",
        mountFailureCode,
      );
      process.stdout.write(code);
    } finally {
      await right.close();
    }
  } finally {
    await left.close();
  }
}

if (import.meta.main && process.argv.length === 4)
  await mountChild(process.argv[2] ?? "", process.argv[3] ?? "");

function mountFailureCode(error: unknown): string {
  if (!(error instanceof ArtifactStorageError)) throw error;
  return error.code;
}

export async function observedMountRoots(mode: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-mount-observation-"));
  const first = join(root, "first");
  const second = join(root, "second");
  await mkdir(first);
  await mkdir(second);
  const left = await openArtifactDirectory(first);
  const right = await openArtifactDirectory(second);
  const leftBacking = mode === "reverse" ? "/backing/parent/child" : "/backing/parent";
  const rightBacking =
    mode === "nested"
      ? "/backing/parent/child"
      : mode === "reverse"
        ? "/backing/parent"
        : mode === "prefix"
          ? "/backing/parent-extra"
          : "/backing/other";
  const table = Buffer.from(
    artifactMountLine("99", leftBacking, first) + artifactMountLine("100", rightBacking, second),
  );
  const read = spyOn(streams, "readFileBytes").mockImplementation(async (file) => {
    if (file === ArtifactMountSettings.table) return table;
    if (file === ArtifactMountSettings.descriptor + left.fd) return Buffer.from("mnt_id:\t99\n");
    if (file === ArtifactMountSettings.descriptor + right.fd) return Buffer.from("mnt_id:\t100\n");
    throw new Error("An unexpected kernel fixture path was read.");
  });
  try {
    return await checkArtifactRootSeparation(left, right).then(
      () => null,
      (error: unknown) => error,
    );
  } finally {
    read.mockRestore();
    await left.close();
    await right.close();
    await rm(root, { recursive: true, force: true });
  }
}
