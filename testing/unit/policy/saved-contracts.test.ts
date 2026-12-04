import { expect, test } from "bun:test";
import {
  acceptedHookChanges,
  hookChangeContract,
  refusedHookChanges,
  savedPolicyContract,
  simplePolicyCases,
} from "../../factories/policy-contracts.ts";

test.each(["cspell.json", "dprint.json"])("accepts the checked policy: %s", async (file) => {
  expect(await savedPolicyContract(file, false)).toBe(true);
});
test.each(["cspell.json", "dprint.json"])(
  "refuses changed word exceptions or document plugins: %s",
  async (file) => {
    expect(await savedPolicyContract(file, true)).toBe(false);
  },
);
test.each(acceptedHookChanges)("accepts a consistent Git change: $kind", (value) => {
  expect(hookChangeContract(value)).toBe(true);
});
test.each(refusedHookChanges)(
  "refuses an unsafe or inconsistent Git change: $path $kind",
  (value) => {
    expect(hookChangeContract(value)).toBe(false);
  },
);
test.each(simplePolicyCases)(
  "enforces source, sharing, and setup contracts: %#",
  ({ schema, value, valid }) => {
    expect(schema.safeParse(value).success).toBe(valid);
  },
);
