import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { commandOutput, commandStatus } from "../../tooling/scripts/hook-process.ts";
import { workspaceRoot } from "./paths.ts";

export const hookChainCases = [
  { first: 0, second: 0, expected: 0, trail: "first\nsecond\n" },
  { first: 0, second: 1, expected: 1, trail: "first\nsecond\n" },
  { first: 1, second: 0, expected: 1, trail: "first\n" },
  { first: 2, second: 0, expected: 1, trail: "first\n" },
];

export async function hookChainFixture(first: number, second: number) {
  const root = await mkdtemp(join(tmpdir(), "titan-hook-chain-"));
  try {
    await commandOutput(["git", "init", "--quiet", root], { cwd: root });
    for (const [name, code] of [
      ["first", first],
      ["second", second],
    ] as const) {
      await writeFile(
        join(root, `${name}.ts`),
        `import { appendFile } from "node:fs/promises"; await appendFile("trail", "${name}\\n"); process.exit(${code});`,
      );
    }
    await writeFile(
      join(root, "lefthook.yml"),
      JSON.stringify({
        "pre-commit": {
          piped: true,
          jobs: [
            { name: "first", run: "bun first.ts" },
            { name: "second", run: "bun second.ts" },
          ],
        },
      }),
    );
    await commandOutput(["git", "add", "--", "lefthook.yml", "first.ts", "second.ts"], {
      cwd: root,
    });
    const code = await commandStatus(
      [join(workspaceRoot, "node_modules/.bin/lefthook"), "run", "pre-commit"],
      root,
    );
    return { code, trail: await readFile(join(root, "trail"), "utf8") };
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
