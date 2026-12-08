import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkInstalledPackages } from "../../tooling/scripts/package-checks.ts";
import { inputsHash, runTests } from "../../tooling/scripts/test-runner.ts";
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

export async function inputsHashes() {
  const root = await mkdtemp(join(tmpdir(), "titan-inputs-"));
  await mkdir(join(root, "packages"), { recursive: true });
  await mkdir(join(root, "packages", "node_modules"), { recursive: true });
  await Bun.write(join(root, "package.json"), "{}");
  await Bun.write(join(root, "packages", "a.ts"), "one");
  const first = await inputsHash(root);
  await Bun.write(join(root, "packages", "node_modules", "x.ts"), "ignored");
  const ignored = await inputsHash(root);
  await Bun.write(join(root, "packages", "a.ts"), "two");
  const changed = await inputsHash(root);
  await rm(root, { recursive: true, force: true });
  return { first, ignored, changed };
}
