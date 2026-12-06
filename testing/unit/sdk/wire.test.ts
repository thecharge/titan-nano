import { expect, test } from "bun:test";
import { sdkStreamFrame } from "../../factories/sdk.ts";
import { sdkStreamChunks } from "../../factories/sdk-close.ts";
import { invalidWireFrames, wireCases, wireEvent, wireFrame } from "../../factories/sdk-wire.ts";

test.each(wireCases)("SDK reads wire line endings: %j", async ({ ending, chunkBytes }) => {
  expect(await sdkStreamFrame(wireFrame(ending), chunkBytes)).toEqual({
    value: wireEvent,
    done: false,
  });
});

test.each(["\n", "\r\n"])("SDK reads comments beside an event: %j", async (ending) => {
  expect(await sdkStreamFrame(wireFrame(ending, ": café\n"), 1)).toEqual({
    value: wireEvent,
    done: false,
  });
});

test.each(invalidWireFrames)("SDK refuses invalid wire frames: %j", async (frame) => {
  await expect(sdkStreamFrame(frame, 1)).rejects.toBeInstanceOf(Error);
});

test.each(["empty", "heartbeat"])("SDK closes a checked stream: %s", async (mode) => {
  expect(await sdkStreamChunks(mode)).toEqual({ value: undefined, done: true });
});

test.each(["missing-body", "large-chunk", "large-buffer", "large-frame", "partial", "wrong-id"])(
  "SDK refuses an unsafe stream boundary: %s",
  async (mode) => {
    await expect(sdkStreamChunks(mode)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  },
);
