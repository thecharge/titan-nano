import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const mutationCases = [
  {
    name: "assertion failure is a kill",
    source: 'import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(2); });',
    exitCode: 1,
  },
  {
    name: "thrown error is not a kill",
    source: 'import { test } from "bun:test";\ntest("a", () => { throw new Error("boom"); });',
    exitCode: 0,
  },
  {
    name: "import error is not a kill",
    source: 'import { missing } from "./missing.ts";\nconsole.log(missing);',
    exitCode: 0,
  },
  {
    name: "passing test survives",
    source: 'import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(1); });',
    exitCode: 0,
  },
] as const;

export async function mutationFixture(source: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "titan-mutation-"));
  const file = join(directory, "sample.test.ts");
  await writeFile(file, source);
  return file;
}
