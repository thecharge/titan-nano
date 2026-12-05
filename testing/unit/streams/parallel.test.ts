import { expect, test } from "bun:test";
import { mapCapped } from "@titan/streams";
import {
  cappedFailure,
  cappedOrder,
  changedParallelInput,
  refusedParallelWork,
} from "../../factories/parallel.ts";

test.each(["append", "replace"])("keeps the original bounded input list: %s", async (mode) => {
  expect(await changedParallelInput(mode)).toEqual({ results: [0, 1, 2], started: [0, 1, 2] });
});

test.each([2, 3])("starts lazy bounded work and retains result order: %s", async (limit) => {
  const result = await cappedOrder(limit);
  expect(result.initial).toEqual(Array.from({ length: limit }, (_, index) => index));
  expect(result.peak).toBe(limit);
  expect(result.finished[0]).toBe(limit - 1);
  expect(result.results).toEqual([0, 2, 4, 6, 8, 10]);
  expect(result.active).toBe(0);
});

test.each([false, true])(
  "drains active work and preserves the first failure: %s",
  async (second) => {
    const error = new Error("First work failure.");
    const result = await cappedFailure(error, second);
    expect(result.early).toEqual({ settled: false, started: [0, 1], finished: [] });
    expect(result.finished).toEqual([1]);
    expect(result.result.rejected).toBe(true);
    expect(result.result.error).toBe(error);
  },
);

test.each([undefined, null])("preserves a non-Error rejection: %s", async (failure) => {
  const result = await cappedFailure(failure, true);
  expect(result.result.rejected).toBe(true);
  expect(result.result.error).toBe(failure);
  expect(result.early.started).toEqual([0, 1]);
});

test.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 9])(
  "refuses an invalid parallel limit before invoking work: %s",
  async (limit) => {
    expect(await refusedParallelWork(2, limit)).toEqual({ refused: true, calls: 0 });
  },
);

test.each([4097, 4098])("refuses an oversized batch before invoking work: %s", async (count) => {
  expect(await refusedParallelWork(count, 2)).toEqual({ refused: true, calls: 0 });
});

test.each([1, 2])("finishes an empty batch without invoking work: %s", async (limit) => {
  let calls = 0;
  expect(await mapCapped([], limit, async () => calls++)).toEqual([]);
  expect(calls).toBe(0);
});
