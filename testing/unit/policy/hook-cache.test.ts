import { expect, test } from "bun:test";
import { cacheCases, cacheFixture } from "../../factories/hook-cache.ts";

test.each(cacheCases)(
  "reuses only a matching successful check receipt: $mode",
  async ({ mode, expected }) => {
    expect(await cacheFixture(mode)).toBe(expected);
  },
);
