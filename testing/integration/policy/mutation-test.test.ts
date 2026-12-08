import { expect, test } from "bun:test";
import { join } from "node:path";
import { mutationArguments, mutationCases } from "../../factories/mutation-cases.ts";

const wrapper = join(import.meta.dir, "../../../tooling/scripts/mutation-test.ts");

test.each(mutationCases)("mutation runner: $name", async ({ sources, exitCode }) => {
  const child = Bun.spawn([process.execPath, wrapper, ...(await mutationArguments(sources))], {
    stdout: "pipe",
    stderr: "pipe",
  });
  expect(await child.exited).toBe(exitCode);
});
