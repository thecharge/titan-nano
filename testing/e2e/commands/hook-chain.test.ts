import { expect, test } from "bun:test";
import { hookChainCases, hookChainFixture } from "../../factories/hook-chain.ts";

test.each(hookChainCases)(
  "stops the hook chain after failure: %#",
  async ({ first, second, expected, trail }) => {
    const result = await hookChainFixture(first, second);
    expect(result.code).toBe(expected);
    expect(result.trail).toBe(trail);
  },
);
