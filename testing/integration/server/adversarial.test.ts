import { expect, test } from "bun:test";
import {
  fuzzRequests,
  monkeyRequests,
  replayProperty,
  seededChoices,
} from "../../factories/adversarial.ts";

test.each([17, 319])(
  "preserves create meaning across key order and whitespace, seed=%s",
  async (seed) => {
    expect(await replayProperty(seed, false)).toEqual(Array(12).fill(true));
  },
);

test.each([17, 319])("refuses changed retries, seed=%s", async (seed) => {
  expect(await replayProperty(seed, true)).toEqual(Array(12).fill(true));
});

test.each([
  { seed: 17, operation: "catalog.create" },
  { seed: 319, operation: "catalog.update" },
])(
  "rejects bounded malformed requests without changing records: $seed $operation",
  async ({ seed, operation }) => {
    expect(await fuzzRequests(seed, operation)).toEqual({
      results: Array(32).fill(400),
      unchanged: true,
    });
  },
);

test.each([17, 319])(
  "keeps record versions through random operation sequences, seed=%s",
  async (seed) => {
    expect(await monkeyRequests(seed)).toEqual(Array(24).fill(true));
  },
);

test.each([17, 319])("repeats seeded choices exactly: %s", (seed) => {
  expect(seededChoices(seed, 32, 8)).toEqual(seededChoices(seed, 32, 8));
  expect(seededChoices(seed, 32, 8).every((choice) => choice >= 0 && choice < 8)).toBe(true);
});

test.each([-1, 65])("refuses unbounded generated work: %s", (count) => {
  expect(() => seededChoices(17, count, 8)).toThrow(RangeError);
});
