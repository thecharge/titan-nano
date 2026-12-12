import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { commandOutput } from "../../tooling/scripts/hook-process.ts";
import { checkInstalledPackages } from "../../tooling/scripts/package-checks.ts";
import { receiptPath, runTests } from "../../tooling/scripts/test-runner.ts";
import { workspaceRoot } from "./paths.ts";

export const runnerCases = [
  { testCode: 0, gateCode: 0, expected: 0, directory: false },
  { testCode: 0, gateCode: 0, expected: 0, directory: true },
  { testCode: 1, gateCode: 0, expected: 1, directory: false },
  { testCode: 0, gateCode: 1, expected: 1, directory: true },
];
export const invalidSelections = [
  { selected: ["--coverage=false"] },
  { selected: ["../private"] },
  { selected: ["testing/missing.test.ts"] },
  { selected: ["--fast"] },
];

export async function testPlan(
  testCode: number,
  gateCode: number,
  directory: boolean,
  documentationCode = 0,
) {
  const observed: string[][] = [];
  const code = await runTests(
    workspaceRoot,
    [directory ? "testing/unit/policy" : "testing/unit/policy/delivery.test.ts"],
    async (command) => {
      observed.push([...command]);
      return observed.length === 1
        ? testCode
        : observed.length === 2
          ? gateCode
          : documentationCode;
    },
  );
  return { code, commands: observed };
}

export async function invalidTestPlan(selected: unknown) {
  return runTests(workspaceRoot, selected, async () => {
    throw new Error("An invalid selector must not start a child.");
  });
}

export async function packagePlan(testCode: number, gateCode: number, registry: boolean) {
  const commands: string[][] = [];
  const code = await checkInstalledPackages(
    workspaceRoot,
    registry ? "registry" : "package",
    async (command) => {
      commands.push([...command]);
      return commands.length === 1 ? testCode : gateCode;
    },
  );
  return { code, commands };
}

export const shardInputPaths = [
  "formal/lease.dfy",
  "documentation/inputs/guide.md",
  "README.md",
  "tsconfig.json",
  "patches/example.patch",
  "openspec/changes/example/tasks.md",
  "lefthook.yml",
];

export async function shardReceiptFor(path: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-inputs-"));
  const git = (...args: string[]) => commandOutput(["git", ...args], { cwd: root });
  const group = ["testing/unit/example.test.ts"];
  try {
    await git("init", "--quiet");
    const file = join(root, path);
    await mkdir(dirname(file), { recursive: true });
    await Bun.write(file, "original\n");
    await git("add", "--", path);
    const first = receiptPath(await git("write-tree"), group);
    await Bun.write(file, "changed\n");
    const unstaged = receiptPath(await git("write-tree"), group);
    await git("add", "--", path);
    const staged = receiptPath(await git("write-tree"), group);
    return { first, unstaged, staged };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
