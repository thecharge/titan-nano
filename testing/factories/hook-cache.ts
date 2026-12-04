import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HookCheckScope, HookVerification } from "@titan/constants";
import { commandOutput } from "../../tooling/scripts/hook-process.ts";
import { markTreeVerified, treeVerified } from "../../tooling/scripts/hook-verified.ts";

export const cacheCases = [
  { mode: "full", expected: true },
  { mode: "documentation", expected: true },
  { mode: "git-file", expected: true },
  { mode: "missing", expected: false },
  { mode: "scope", expected: false },
  { mode: "tree", expected: false },
  { mode: "expired", expected: false },
  { mode: "future", expected: false },
  { mode: "runtime", expected: false },
  { mode: "corrupt", expected: false },
];

export async function cacheFixture(mode: string) {
  const root = await realpath(await mkdtemp(join(tmpdir(), "titan-hook-cache-")));
  try {
    await commandOutput(["git", "init", "--quiet", root], { cwd: root });
    const tree = "a".repeat(40);
    const scope = mode === "documentation" ? HookCheckScope.Documentation : HookCheckScope.Full;
    if (mode !== "missing") await markTreeVerified(root, tree, scope);
    if (["expired", "future", "runtime", "corrupt"].includes(mode)) await changeReceipt(root, mode);
    let reader = root;
    if (mode === "git-file") {
      reader = join(root, "linked");
      await mkdir(reader);
      await writeFile(join(reader, ".git"), `gitdir: ${join(root, ".git")}\n`);
    }
    const verified = await treeVerified(
      reader,
      mode === "tree" ? "b".repeat(40) : tree,
      mode === "scope" ? HookCheckScope.Documentation : scope,
    );
    return verified;
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function changeReceipt(root: string, mode: string) {
  const directory = join(root, ".git", HookVerification.directory);
  const name = (await readdir(directory))[0];
  if (!name) throw new Error("No test receipt was written.");
  const path = join(directory, name);
  const receipt = JSON.parse(await readFile(path, "utf8"));
  if (mode === "expired") receipt.createdAt -= HookVerification.lifetimeMs;
  if (mode === "future") receipt.createdAt += HookVerification.lifetimeMs;
  if (mode === "runtime") receipt.runtime = "another runtime";
  await writeFile(path, mode === "corrupt" ? "broken" : JSON.stringify(receipt));
}
