import { expect, test } from "bun:test";
import {
  changedRunRead,
  exhaustedRun,
  fullRunBytes,
  fullRunHistory,
  refusedRun,
  retiredRunInput,
  revokedRun,
} from "../../factories/runs.ts";

test.each(["token", "session", "revision", "dependency"])(
  "enforces the saved task claim guard: %s",
  async (mode) => {
    expect(await refusedRun(mode)).toBe(409);
  },
);
test.each(["first", "second"])("refuses revoked run inputs: %s", async (mode) => {
  expect(await revokedRun(mode)).toEqual({ denied: true, list: 0, claimDenied: true, mode });
});
test.each(["first", "second"])("retains exhausted work: %s", async (mode) => {
  expect(await exhaustedRun(mode)).toEqual({
    failed: true,
    attempts: 3,
    refused: true,
    status: 200,
    mode,
  });
});

test.each(["workflow", "skill"])("refuses removed inputs for new runs: %s", async (kind) => {
  expect(await retiredRunInput(kind, "mcp")).toEqual({
    refused: true,
    count: 1,
    retained: true,
    replay: true,
  });
});

test.each([
  { mode: "cancel", status: 200, state: "cancelled", history: 129, revision: 129 },
  { mode: "complete", status: 200, state: "awaiting-review", history: 129, revision: 129 },
  { mode: "renew", status: 503, state: "running", history: 128, revision: 128 },
  { mode: "continue", status: 503, state: "running", history: 128, revision: 128 },
])("preserves a final history slot: $mode", async ({ mode, ...expected }) => {
  expect(await fullRunHistory(mode)).toEqual(expected);
});

test.each([
  { mode: "cancel", status: 200, state: "cancelled", unchanged: false },
  { mode: "complete", status: 200, state: "awaiting-review", unchanged: false },
  { mode: "escaped", status: 200, state: "awaiting-review", unchanged: false },
  { mode: "over-cancel", status: 409, state: "running", unchanged: true },
  { mode: "over-complete", status: 409, state: "running", unchanged: true },
  { mode: "renew", status: 409, state: "running", unchanged: true },
  { mode: "continue", status: 409, state: "running", unchanged: true },
])("preserves room for closing at the byte limit: $mode", async ({ mode, ...expected }) => {
  expect(await fullRunBytes(mode)).toEqual({ ...expected, retained: true });
});

test.each([
  { mode: "missing", count: 0, error: null },
  { mode: "internal", count: null, error: "INTERNAL_ERROR" },
])("keeps list-time read failures distinct: $mode", async ({ mode, count, error }) => {
  const result = await changedRunRead(mode);
  expect(result.count).toBe(count);
  expect(result.error).toBe(error);
});
