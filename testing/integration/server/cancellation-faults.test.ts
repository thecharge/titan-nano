import { expect, test } from "bun:test";
import {
  blockedHealthRead,
  cancelledRetryRegistration,
  sdkNetworkFailure,
} from "../../factories/cancellation-faults.ts";

test.each(["access", "database"])(
  "cancels a stalled health query: %s",
  async (mode) => {
    const result = await blockedHealthRead(mode);
    expect(result.failed).toBe(true);
    expect(result.elapsed).toBeGreaterThanOrEqual(4500);
    expect(result.elapsed).toBeLessThan(8000);
  },
  10000,
);

test("cancels a retry that stops while its listener is being added", async () => {
  const result = await cancelledRetryRegistration();
  expect(result.failed).toBe(true);
  expect(result.aborted).toBe(true);
  expect(result.elapsed).toBeLessThan(500);
});

test.each([
  { mode: "type", requests: 3 },
  { mode: "plain", requests: 1 },
])(
  "retries network errors without retrying application errors: $mode",
  async ({ mode, requests }) => {
    expect(await sdkNetworkFailure(mode)).toEqual({ failed: true, requests });
  },
);
