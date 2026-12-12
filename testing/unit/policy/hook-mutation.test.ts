import { expect, test } from "bun:test";
import { HookMutationCommand, HookTestCommand } from "@titan/constants";
import { hookFormalScope, hookMutationScope } from "../../factories/hook-cache.ts";

test.each([
  { staticOnly: false, mutationExit: 0, expected: 0 },
  { staticOnly: false, mutationExit: 1, expected: 1 },
  { staticOnly: true, mutationExit: 0, expected: 0 },
  { staticOnly: true, mutationExit: 1, expected: 0 },
])("checks mutation in full scope only: %#", async ({ staticOnly, mutationExit, expected }) => {
  const { result, steps } = await hookMutationScope(staticOnly, mutationExit);
  expect(result).toBe(expected);
  expect(steps).toEqual(staticOnly ? [] : [HookTestCommand, HookMutationCommand]);
});

test.each([
  ["commit", 0, { result: 0, proofRan: false, testsRan: false }],
  ["commit", 1, { result: 0, proofRan: false, testsRan: false }],
  ["documentation", 0, { result: 0, proofRan: true, testsRan: false }],
  ["documentation", 1, { result: 1, proofRan: true, testsRan: false }],
  ["full", 0, { result: 0, proofRan: true, testsRan: true }],
  ["full", 1, { result: 1, proofRan: true, testsRan: false }],
])("places formal checks in the push gate: %s (%s)", async (mode, proofExit, expected) => {
  expect(await hookFormalScope(mode, proofExit)).toEqual(expected);
});
