import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MutationRun } from "@titan/constants";

export const mutationCases = [
  {
    name: "assertion failure is a kill",
    sources: ['import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(2); });'],
    exitCode: 1,
  },
  {
    name: "thrown error is not a kill",
    sources: ['import { test } from "bun:test";\ntest("a", () => { throw new Error("boom"); });'],
    exitCode: 0,
  },
  {
    name: "import error is not a kill",
    sources: ['import { missing } from "./missing.ts";\nconsole.log(missing);'],
    exitCode: 0,
  },
  {
    name: "passing test survives",
    sources: ['import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(1); });'],
    exitCode: 0,
  },
  {
    name: "assertion in a later group is a kill",
    sources: [
      'import { test } from "bun:test";\ntest("a", () => { throw new Error("boom"); });',
      'import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(2); });',
    ],
    exitCode: 1,
  },
  {
    name: "assertion in the first group is a kill",
    sources: [
      'import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(2); });',
      'import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(1); });',
    ],
    exitCode: 1,
  },
  {
    name: "two passing groups survive",
    sources: [
      'import { test, expect } from "bun:test";\ntest("a", () => { expect(1).toBe(1); });',
      'import { test, expect } from "bun:test";\ntest("a", () => { expect(2).toBe(2); });',
    ],
    exitCode: 0,
  },
] as const;

async function mutationFixture(source: string): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "titan-mutation-"));
  const file = join(directory, "sample.test.ts");
  await writeFile(file, source);
  return file;
}

export async function mutationArguments(sources: readonly string[]): Promise<string[]> {
  const files: string[] = [];
  for (const source of sources) files.push(await mutationFixture(source));
  return files.flatMap((file, index) => (index === 0 ? [file] : [MutationRun.dashes, file]));
}
