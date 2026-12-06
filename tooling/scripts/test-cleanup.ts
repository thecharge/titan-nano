import { lstat, readFile, realpath, rm } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
  FileEncoding,
  HookFile,
  ProcessIo,
  TestCleanup,
  TestCleanupKind,
  TextSymbol,
} from "@titan/constants";
import { TestCleanupMessage } from "@titan/messages";
import {
  TestCleanupManifestSchema,
  TestCleanupRuntimeSchema,
  type TestCleanupTarget,
  TestCleanupTargetsSchema,
} from "@titan/types";
import { readOutput } from "./hook-process.ts";
import { checkedTestCleanupTarget, testCleanupOwner } from "./test-cleanup-policy.ts";

const { values } = parseArgs({ options: TestCleanup.Options, strict: true });
const runtime = TestCleanupRuntimeSchema.parse(values.runtime);
const root = await realpath(resolve(values.project ?? process.cwd()));
const manifest = TestCleanupManifestSchema.parse(
  JSON.parse(await readFile(resolve(root, HookFile.Manifest), FileEncoding.Utf8)),
);
if (manifest.name !== TestCleanup.ManifestName) throw new Error(TestCleanupMessage.Invalid);

async function podman(args: readonly string[]): Promise<string> {
  const child = Bun.spawn([runtime, ...args], {
    cwd: root,
    stdout: ProcessIo.Pipe,
    stderr: ProcessIo.Inherit,
    timeout: TestCleanup.CommandMilliseconds,
  });
  try {
    const output = await readOutput(child.stdout);
    if ((await child.exited) !== 0) throw new Error(TestCleanupMessage.Failed);
    return output.trim();
  } finally {
    if (child.exitCode === null) child.kill();
    await child.exited;
  }
}

async function labels(kind: TestCleanupKind, id: string): Promise<boolean> {
  const format =
    kind === TestCleanupKind.Container ? TestCleanup.ContainerLabels : TestCleanup.VolumeLabels;
  const command =
    kind === TestCleanupKind.Container
      ? TestCleanup.Commands.InspectContainer
      : TestCleanup.Commands.InspectVolume;
  return testCleanupOwner(JSON.parse(await podman([...command, TestCleanup.Format, format, id])));
}

async function inventory(kind: TestCleanupKind, label: string): Promise<TestCleanupTarget[]> {
  const command =
    kind === TestCleanupKind.Container
      ? TestCleanup.Commands.Containers
      : TestCleanup.Commands.Volumes;
  const output = await podman([...command, TestCleanup.Filter, TestCleanup.LabelFilter + label]);
  return output
    .split(TextSymbol.Newline)
    .filter(Boolean)
    .map((id) => checkedTestCleanupTarget({ kind, id }));
}

async function ownedTargets(kind: TestCleanupKind): Promise<TestCleanupTarget[]> {
  const targets = await inventory(kind, TestCleanup.Label);
  const owned: TestCleanupTarget[] = [];
  for (const target of TestCleanupTargetsSchema.parse(targets)) {
    if (await labels(kind, target.id)) owned.push(target);
  }
  return owned;
}

async function cacheTarget(id: string): Promise<boolean> {
  const path = resolve(root, id);
  const entry = await lstat(path).catch((error: NodeJS.ErrnoException) => {
    if (error.code === TestCleanup.Missing) return null;
    throw error;
  });
  if (!entry) return false;
  if (entry.isSymbolicLink() || (await realpath(dirname(path))) !== dirname(path))
    throw new Error(TestCleanupMessage.Invalid);
  return true;
}

async function plan(): Promise<TestCleanupTarget[]> {
  const targets = await ownedTargets(TestCleanupKind.Container);
  targets.push(...(await ownedTargets(TestCleanupKind.Volume)));
  if (values.images) {
    const images = await podman(TestCleanup.Commands.Images);
    targets.push(
      ...images
        .split(TextSymbol.Newline)
        .filter((id) => TestCleanup.Image.test(id))
        .map((id) => checkedTestCleanupTarget({ kind: TestCleanupKind.Image, id })),
    );
  }
  if (values.cache) {
    targets.push(...(await cacheTargets()));
  }
  return TestCleanupTargetsSchema.parse([
    ...new Map(
      targets.map((target) => [target.kind + TextSymbol.Colon + target.id, target]),
    ).values(),
  ]);
}

async function remove(target: TestCleanupTarget): Promise<void> {
  const { kind, id } = checkedTestCleanupTarget(target);
  if (kind === TestCleanupKind.Cache) {
    if (await cacheTarget(id)) await rm(resolve(root, id), { recursive: true, force: true });
    return;
  }
  if (kind === TestCleanupKind.Image) {
    await podman([...TestCleanup.Commands.RemoveImage, id]);
    return;
  }
  if (!(await labels(kind, id))) throw new Error(TestCleanupMessage.Invalid);
  await podman(
    kind === TestCleanupKind.Container
      ? [...TestCleanup.Commands.RemoveContainer, id]
      : [...TestCleanup.Commands.RemoveVolume, id],
  );
}

try {
  const targets = await plan();
  console.log(JSON.stringify({ apply: values.apply, targets }));
  if (values.apply) {
    await removeTargets(targets);
  }
  console.log(values.apply ? TestCleanupMessage.Applied : TestCleanupMessage.Preview);
} catch {
  console.error(TestCleanupMessage.Failed);
  process.exitCode = 1;
}

async function cacheTargets(): Promise<TestCleanupTarget[]> {
  const targets: TestCleanupTarget[] = [];
  for (const id of TestCleanup.Caches) {
    if (await cacheTarget(id)) targets.push({ kind: TestCleanupKind.Cache, id });
  }
  return targets;
}

async function removeTargets(targets: readonly TestCleanupTarget[]): Promise<void> {
  for (const target of targets) await remove(target);
}
