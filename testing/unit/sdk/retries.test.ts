import { expect, test } from "bun:test";
import { ErrorCode } from "@titan/constants";
import {
  cancelledRetry,
  mismatchedVersion,
  networkRetry,
  retryCases,
  retryJourney,
} from "../../factories/service-controls.ts";

test.each(retryCases)(
  "bounds SDK retries: $status / $attempts / $retryAfter",
  async ({ status, failures, attempts, expected, success, retryAfter }) => {
    const result = await retryJourney(status, failures, attempts, retryAfter);
    expect(result.requests).toBe(expected);
    expect(result.success).toBe(success);
    expect(new Set(result.bodies).size).toBe(1);
  },
);

test.each([false, true])("cancels a retry wait, deadline=%s", async (deadline) => {
  const result = await cancelledRetry(deadline);
  expect(result.requests).toBe(1);
  expect(result.aborted).toBe(true);
});

test.each([false, true])("rejects a mismatched response version, stream=%s", async (stream) => {
  const result = await mismatchedVersion(stream);
  expect(result.requests).toBe(1);
  expect(result.error).toBe(ErrorCode.apiVersion);
});

test.each([1, 2])("recovers after a closed network connection: %s", async (failures) => {
  const result = await networkRetry(failures);
  expect(result).toEqual({ requests: failures + 1, result: { result: [] }, failed: false });
});
test("stops after three failed network attempts", async () => {
  const result = await networkRetry(5);
  expect(result.failed).toBe(true);
  expect(result.requests).toBe(3);
});
