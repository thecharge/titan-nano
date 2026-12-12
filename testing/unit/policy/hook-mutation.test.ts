import { expect, test } from "bun:test";
import { HookMutationCommand, HookTestCommand } from "@titan/constants";
import { hookMutationScope } from "../../factories/hook-cache.ts";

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
