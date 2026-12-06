import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { ReadmeHydration } from "@titan/constants";
import { HookPolicySchema } from "@titan/types";
import { hydrateReadmes } from "../../tooling/scripts/hydrate-readmes.ts";
import { workspaceRoot } from "./paths.ts";

export const readmeHookCases = [
  { mutation: "unchanged", accepted: true },
  { mutation: "copy", accepted: true },
  { mutation: "missing", accepted: false },
  { mutation: "unstaged", accepted: false },
  { mutation: "reordered", accepted: false },
  { mutation: "continue-after-failure", accepted: false },
  { mutation: "missing-failure-stop", accepted: false },
];

export async function readmeHookAccepted(mutation: string): Promise<boolean> {
  const parsed = HookPolicySchema.parse(
    Bun.YAML.parse(await readFile(join(workspaceRoot, "lefthook.yml"), "utf8")),
  );
  const policy = structuredClone(parsed);
  const jobs: unknown[] = policy["pre-commit"].jobs;
  if (mutation === "missing") jobs.splice(2, 1);
  if (mutation === "unstaged") Object.assign(jobs[2] ?? {}, { stage_fixed: false });
  if (mutation === "reordered") jobs.reverse();
  if (mutation === "continue-after-failure") Object.assign(policy["pre-commit"], { piped: false });
  if (mutation === "missing-failure-stop") Reflect.deleteProperty(policy["pre-commit"], "piped");
  return HookPolicySchema.safeParse(policy).success;
}

export async function readmeHydrationFixture(outcome: string, repeated: boolean) {
  const root = await mkdtemp(join(tmpdir(), "titan-readme-hydration-"));
  const calls: string[][] = [];
  try {
    for (const file of [...ReadmeHydration.outputs, ReadmeHydration.input]) {
      await mkdir(dirname(join(root, file)), { recursive: true });
      await writeFile(
        join(root, file),
        file === ReadmeHydration.input ? "# Product page\n" : "Before\n",
      );
    }
    const run = async (command: readonly string[]) => {
      calls.push([...command]);
      if (command[0] === "git") return outcome === "unstaged" ? 1 : 0;
      await writeFile(join(root, ReadmeHydration.outputs[1]), "After\n");
      if (outcome === "throw") throw new Error("Test runner failure");
      return outcome === "fail" ? 1 : 0;
    };
    let code = 1;
    try {
      code = await hydrateRepeated(root, run, repeated);
    } catch {}
    return {
      code,
      calls,
      root: await readFile(join(root, ReadmeHydration.root), "utf8"),
      package: await readFile(join(root, ReadmeHydration.outputs[1]), "utf8"),
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function hydrateRepeated(
  root: string,
  run: (command: readonly string[]) => Promise<number>,
  repeated: boolean,
): Promise<number> {
  const code = await hydrateReadmes(root, run);
  return repeated ? hydrateReadmes(root, run) : code;
}
