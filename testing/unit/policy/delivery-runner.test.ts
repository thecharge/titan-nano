import { expect, test } from "bun:test";
import { receiptPath } from "../../../tooling/scripts/test-runner.ts";
import {
  invalidSelections,
  invalidTestPlan,
  packagePlan,
  runnerCases,
  shardInputPaths,
  shardReceiptFor,
  testPlan,
} from "../../factories/delivery-runner.ts";

test.each(runnerCases)(
  "enforces coverage after local tests: %#",
  async ({ testCode, gateCode, expected, directory }) => {
    const result = await testPlan(testCode, gateCode, directory);
    expect(result.code).toBe(expected);
    expect(result.commands).toHaveLength(expected === 0 ? 3 : 2);
    expect(result.commands[0]).toContain("--coverage");
    expect(result.commands[0]).toContain("--coverage-reporter=lcov");
    expect(result.commands[1]?.slice(1)).toEqual(["run", "check:coverage"]);
    expect(result.commands[2]?.slice(1)).toEqual(
      expected === 0 ? ["run", "check:documentation-package"] : undefined,
    );
  },
);

test.each([1, 7])("blocks successful tests when documentation exits with %s", async (code) => {
  const result = await testPlan(0, 0, false, code);
  expect(result.code).toBe(code);
  expect(result.commands).toHaveLength(3);
  expect(result.commands[2]?.slice(1)).toEqual(["run", "check:documentation-package"]);
});

test.each(runnerCases)(
  "blocks package qualification with an open release gate: %#",
  async ({ testCode, gateCode, expected, directory }) => {
    const result = await packagePlan(testCode, gateCode, directory);
    expect(result.code).toBe(expected);
    expect(result.commands).toHaveLength(2);
    expect(result.commands[0]).toContain("./testing/e2e/server/installed-sdk.test.ts");
    expect(result.commands[1]?.slice(1)).toEqual(["run", "check:release"]);
  },
);

test.each(invalidSelections)("refuses unchecked test selections: %j", async ({ selected }) => {
  await expect(invalidTestPlan(selected)).rejects.toThrow();
});

test.each(shardInputPaths)("changes the shard receipt when %s is staged", async (file) => {
  const { first, unstaged, staged } = await shardReceiptFor(file);
  expect(first).toEqual(expect.any(String));
  expect(unstaged).toBe(first);
  expect(staged).toEqual(expect.any(String));
  expect(staged).not.toBe(first);
});

test.each([undefined, "invalid"])("keeps shard caching off for an invalid tree: %s", (tree) => {
  expect(receiptPath(tree, ["case.test.ts"])).toBeNull();
});

test.each(["a", "b"])("separates shard selections for tree %s", (character) => {
  const tree = character.repeat(40);
  expect(receiptPath(tree, ["a", "b,c"])).not.toBe(receiptPath(tree, ["a,b", "c"]));
  expect(receiptPath(tree, ["a", "b"])).not.toBe(receiptPath(tree, ["b", "a"]));
});
