import { expect, test } from "bun:test";
import { join } from "node:path";
import { mutationCases, mutationFixture } from "../../factories/mutation-cases.ts";

const wrapper = join(import.meta.dir, "../../../tooling/scripts/mutation-test.ts");

test.each(mutationCases)("mutation runner: $name", async ({ source, exitCode }) => {
  const file = await mutationFixture(source);
  const child = Bun.spawn([process.execPath, wrapper, file], { stdout: "pipe", stderr: "pipe" });
  expect(await child.exited).toBe(exitCode);
});
