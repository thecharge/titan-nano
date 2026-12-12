import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { leaseProofConfiguration } from "@titan/config";
import { HookCheckScope, HookCommand, HookVerification, LeaseProof, Text } from "@titan/constants";
import { atomicWrite, readFileBytes } from "@titan/streams";
import { GitObjectSchema, HookVerificationSchema } from "@titan/types";
import { commandOutput } from "./hook-process.ts";
import { checkedLeaseToolchain } from "./lease-proof-tool.ts";

async function runtimeIdentity(root: string, scope: HookCheckScope): Promise<string> {
  const node = await commandOutput(HookVerification.nodeRuntime, { cwd: root });
  if (scope !== HookCheckScope.Commit) await checkedLeaseToolchain(leaseProofConfiguration([]));
  return JSON.stringify([
    process.platform,
    process.arch,
    Bun.version,
    process.versions.node,
    process.execPath,
    node,
    scope === HookCheckScope.Commit ? null : LeaseProof.toolManifest,
  ]);
}

async function receiptPath(
  root: string,
  tree: string,
  scope: HookCheckScope,
  runtime: string,
): Promise<string> {
  const directory = await commandOutput([HookCommand.Git, ...HookVerification.commonDirectory], {
    cwd: root,
  });
  const key = createHash(Text.sha256)
    .update(JSON.stringify([GitObjectSchema.parse(tree), scope, runtime]))
    .digest(Text.hex);
  return join(directory, HookVerification.directory, key.slice(0, HookVerification.slotCharacters));
}

export async function treeVerified(
  root: string,
  tree: string,
  scope = HookCheckScope.Full,
): Promise<boolean> {
  try {
    const runtime = await runtimeIdentity(root, scope);
    const bytes = await readFileBytes(
      await receiptPath(root, tree, scope, runtime),
      HookVerification.maximumBytes,
    );
    const receipt = HookVerificationSchema.parse(JSON.parse(bytes.toString()));
    const age = Date.now() - receipt.createdAt;
    return (
      receipt.tree === tree &&
      receipt.scope === scope &&
      receipt.runtime === runtime &&
      age >= 0 &&
      age < HookVerification.lifetimeMs
    );
  } catch {
    return false;
  }
}

export async function markTreeVerified(
  root: string,
  tree: string,
  scope = HookCheckScope.Full,
): Promise<void> {
  const runtime = await runtimeIdentity(root, scope);
  const path = await receiptPath(root, tree, scope, runtime);
  const receipt = HookVerificationSchema.parse({
    version: HookVerification.version,
    tree,
    scope,
    runtime,
    createdAt: Date.now(),
  });
  await mkdir(dirname(path), { recursive: true, mode: HookVerification.privateMode });
  await atomicWrite(path, JSON.stringify(receipt));
}
