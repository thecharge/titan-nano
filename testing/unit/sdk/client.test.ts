import { expect, test } from "bun:test";
import { type OperationKey, TitanClient, TitanClientError } from "@titan/sdk";
import { SdkConfigurationSchema } from "@titan/types";
import {
  sdkDeadline,
  sdkMalformed,
  sdkRequest,
  sdkResponse,
  sdkStreamFrame,
  sdkStreamMedia,
} from "../../factories/sdk.ts";

test.each(["id: 1\ndata: {}\n\n", "event: error\ndata: {}\n\n"])(
  "SDK refuses invalid or failed event frames: %s",
  async (frame) => {
    await expect(sdkStreamFrame(frame)).rejects.toBeInstanceOf(Error);
  },
);

test.each([": keepalive\n\n", ": keepalive\n\n: keepalive\n\n"])(
  "SDK consumes heartbeat frames without inventing events: %s",
  async (frame) => {
    expect(await sdkStreamFrame(frame)).toEqual({ value: undefined, done: true });
  },
);

test.each(["", "/"])("SDK sends checked default input with origin suffix %s", async (suffix) => {
  expect(await sdkRequest(suffix)).toEqual({ result: [] });
});

test.each([403, 409])("SDK preserves checked server errors: %s", async (status) => {
  await expect(sdkResponse(status, { error: "ACCESS_DENIED" })).rejects.toMatchObject({
    code: "ACCESS_DENIED",
    status,
  });
});

test.each([{ result: "wrong" }, { result: [], extra: true }])(
  "SDK rejects invalid successful output: %j",
  async (body) => {
    await expect(sdkResponse(200, body)).rejects.toBeInstanceOf(TitanClientError);
  },
);

test.each(["{", "not json"])("SDK rejects malformed response: %s", async (body) => {
  await expect(sdkMalformed(body)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
});

test.each(["https://titan.example", "http://127.0.0.1:7733"])(
  "SDK accepts secure remote or isolated local origin: %s",
  (origin) => {
    expect(SdkConfigurationSchema.safeParse({ origin }).success).toBe(true);
  },
);

test.each([
  "http://titan.example",
  "https://user:password@titan.example",
  "https://titan.example/path",
  "https://titan.example?token=private",
])("SDK rejects unsafe origin: %s", (origin) => {
  expect(() => new TitanClient({ origin })).toThrow();
});

test.each(["undefined", "not-a-url"])(
  "SDK reports malformed origins as checked input: %s",
  (origin) => {
    expect(SdkConfigurationSchema.safeParse({ origin }).success).toBe(false);
  },
);

test.each(["text/plain", "application/json"])(
  "SDK refuses an unexpected stream type: %s",
  async (media) => {
    await expect(sdkStreamMedia(media)).rejects.toMatchObject({ code: "INVALID_RESPONSE" });
  },
);

test.each([false, true])("SDK completes bounded reads, stream=%s", async (stream) => {
  expect(await sdkDeadline(stream, false)).toEqual(
    stream ? { value: undefined, done: true } : { result: [] },
  );
});

test.each([false, true])("SDK aborts stalled reads, stream=%s", async (stream) => {
  await expect(sdkDeadline(stream, true)).rejects.toMatchObject({ name: "AbortError" });
});

test("SDK rejects an unknown operation with checked TitanClientError", async () => {
  const client = new TitanClient({ origin: "http://127.0.0.1:7733" });
  const badOp = "catalog.unknown" as unknown as OperationKey;
  await expect(client.call(badOp, {} as never)).rejects.toMatchObject({
    code: "INVALID_INPUT",
    status: 0,
  });
});
