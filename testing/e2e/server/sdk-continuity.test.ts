import { expect, test } from "bun:test";
import {
  cancelledSdkContinuity,
  refusedSdkContinuity,
  sdkContinuity,
  sdkNetworkContinuity,
} from "../../factories/sdk-continuity.ts";

test.each(["close", "replay"])("SDK resumes after server replacement and %s", async (mode) => {
  expect(await sdkContinuity(mode)).toEqual({
    same: true,
    connections: 2,
    resumed: true,
    sameOrigin: true,
  });
});

test.each([
  { mode: "revoked", error: "ACCESS_DENIED", connections: 2 },
  { mode: "exhausted", error: "UNAVAILABLE", connections: 3 },
  { mode: "malformed", error: "INVALID_RESPONSE", connections: 1 },
])("SDK stops unsafe or exhausted recovery: %j", async ({ mode, error, connections }) => {
  expect(await refusedSdkContinuity(mode)).toEqual({ error, connections });
});

test.each([
  { mode: "before", connections: 0 },
  { mode: "waiting", connections: 1 },
  { mode: "deadline", connections: 1 },
])("SDK cancels recovery: %j", async ({ mode, connections }) => {
  expect(await cancelledSdkContinuity(mode)).toEqual({ name: "AbortError", connections });
});

test.each([1, 2])("SDK reconnects after %s closed sockets", async (failures) => {
  expect(await sdkNetworkContinuity(failures)).toEqual({
    requests: failures + 1,
    event: true,
    error: null,
  });
});

test.each([3, 5])("SDK bounds persistent socket failure: %s", async (failures) => {
  expect(await sdkNetworkContinuity(failures)).toEqual({
    requests: 3,
    event: false,
    error: "UNAVAILABLE",
  });
});
