import { expect, test } from "bun:test";
import {
  changedRunRead,
  exhaustedRun,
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
  { mode: "missing", count: 0, error: null },
  { mode: "internal", count: null, error: "INTERNAL_ERROR" },
])("keeps list-time read failures distinct: $mode", async ({ mode, count, error }) => {
  const result = await changedRunRead(mode);
  expect(result.count).toBe(count);
  expect(result.error).toBe(error);
});
