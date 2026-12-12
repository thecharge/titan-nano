import { mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  GitChangeKind,
  GitFileMode,
  HookCheckScope,
  HookFormalCommand,
  HookMutationCommand,
  HookTestCommand,
  HookVerification,
  ShardSettings,
} from "@titan/constants";
import { checkHookSnapshot } from "../../tooling/scripts/hook-checks.ts";
import { commandOutput, verificationCommandStatus } from "../../tooling/scripts/hook-process.ts";
import { markTreeVerified, treeVerified } from "../../tooling/scripts/hook-verified.ts";
import { workspaceRoot } from "./paths.ts";

export const cacheCases = [
  { mode: "full", expected: true },
  { mode: "documentation", expected: true },
  { mode: "commit", expected: true },
  { mode: "commit-to-push", expected: false },
  { mode: "git-file", expected: true },
  { mode: "missing", expected: false },
  { mode: "scope", expected: false },
  { mode: "tree", expected: false },
  { mode: "expired", expected: false },
  { mode: "future", expected: false },
  { mode: "runtime", expected: false },
  { mode: "corrupt", expected: false },
];

export const verificationEnvironmentCases = [
  { name: "ordinary environment", values: {} },
  { name: "unrelated GitHub setting", values: { GITHUB_ACTIONS: "false" } },
  { name: "inherited Git directory", values: { GIT_DIR: "/missing-hook-repository" } },
  { name: "inherited common directory", values: { GIT_COMMON_DIR: "/missing-hook-repository" } },
];

export function verificationEnvironmentFixture(values: NodeJS.ProcessEnv) {
  return verificationCommandStatus(
    [
      process.execPath,
      "-e",
      'if (process.env.GIT_DIR || process.env.GIT_COMMON_DIR || process.env.TITAN_HOOK_PROBE !== "kept") process.exit(1);',
    ],
    workspaceRoot,
    { TITAN_HOOK_PROBE: "kept", ...values },
  );
}

export async function cacheFixture(mode: string) {
  const root = await realpath(await mkdtemp(join(tmpdir(), "titan-hook-cache-")));
  try {
    await commandOutput(["git", "init", "--quiet", root], { cwd: root });
    const tree = "a".repeat(40);
    const scope = receiptScope(mode);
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
      ["scope", "commit-to-push"].includes(mode) ? HookCheckScope.Documentation : scope,
    );
    return verified;
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

function receiptScope(mode: string): HookCheckScope {
  if (["commit", "commit-to-push"].includes(mode)) return HookCheckScope.Commit;
  return mode === "documentation" ? HookCheckScope.Documentation : HookCheckScope.Full;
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
export async function hookMutationScope(staticOnly: boolean, mutationExit: number) {
  const steps: (readonly string[])[] = [];
  const previous = process.env[ShardSettings.environment];
  try {
    const result = await checkHookSnapshot(
      workspaceRoot,
      [],
      async (command) => {
        if (command === HookTestCommand || command === HookMutationCommand) steps.push(command);
        return command === HookMutationCommand ? mutationExit : 0;
      },
      () => {},
      null,
      staticOnly,
    );
    return { result, steps };
  } finally {
    if (previous === undefined) delete process.env[ShardSettings.environment];
    else process.env[ShardSettings.environment] = previous;
  }
}

export async function hookFormalScope(mode: string, proofExit: number) {
  const calls: (readonly string[])[] = [];
  const previous = process.env[ShardSettings.environment];
  try {
    const result = await checkHookSnapshot(
      workspaceRoot,
      [],
      async (command) => {
        calls.push(command);
        return command === HookFormalCommand ? proofExit : 0;
      },
      () => {},
      mode === "documentation"
        ? [
            {
              kind: GitChangeKind.Modified,
              old_mode: GitFileMode.Regular,
              new_mode: GitFileMode.Regular,
              path: "docs/development.md",
            },
          ]
        : null,
      mode === "commit",
    );
    return {
      result,
      proofRan: calls.includes(HookFormalCommand),
      testsRan: calls.includes(HookTestCommand),
    };
  } finally {
    if (previous === undefined) delete process.env[ShardSettings.environment];
    else process.env[ShardSettings.environment] = previous;
  }
}
