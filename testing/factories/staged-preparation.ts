import { mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { commandOutput, commandStatus } from "../../tooling/scripts/hook-process.ts";
import { prepareStaged } from "../../tooling/scripts/prepare-staged.ts";

export async function stagedPreparation(mode: string, outcome: string) {
  const root = await mkdtemp(join(tmpdir(), "titan-staged-preparation-"));
  const file = mode === "code" ? "source.ts" : "guide.md";
  const calls: string[][] = [];
  try {
    await commandOutput(["git", "init", "--quiet"], { cwd: root });
    await writeFile(join(root, "private.txt"), "keep this local\n");
    if (outcome === "symlink") await symlink("private.txt", join(root, file));
    else await writeFile(join(root, file), "before\n");
    await commandOutput(["git", "add", "--", file], { cwd: root });
    if (outcome === "unstaged") await writeFile(join(root, file), "keep my edit\n");
    const code = await prepareStaged(root, mode, async (command) => {
      calls.push([...command]);
      if (command[0] === "git") return commandStatus(command, root);
      if (outcome === "failure") return 1;
      await writeFile(join(root, file), "formatted\n");
      return 0;
    });
    return {
      code,
      staged: await commandOutput(["git", "show", `:${file}`], { cwd: root, raw: true }),
      working: await readFile(join(root, file), "utf8"),
      private: await readFile(join(root, "private.txt"), "utf8"),
      calls,
    };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
