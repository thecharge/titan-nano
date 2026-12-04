import { expect, test } from "bun:test";
import {
  cacheCases,
  cacheFixture,
  verificationEnvironmentCases,
  verificationEnvironmentFixture,
} from "../../factories/hook-cache.ts";

test.each(cacheCases)(
  "reuses only a matching successful check receipt: $mode",
  async ({ mode, expected }) => {
    expect(await cacheFixture(mode)).toBe(expected);
  },
);

test.each(verificationEnvironmentCases)(
  "isolates verification from checkout Git settings: $name",
  async ({ values }) => {
    expect(await verificationEnvironmentFixture(values)).toBe(0);
  },
);
