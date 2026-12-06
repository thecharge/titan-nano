import { expect, test } from "bun:test";
import { DeliverySettings } from "@titan/constants";
import { ServerMessages } from "@titan/messages";
import {
  readinessStream,
  readServerReady,
  splitReadiness,
} from "../../factories/process-readiness.ts";

test.each([1, 8])("reads readiness split across chunks at %s", async (split) => {
  const result = await splitReadiness(split);
  expect(result.output).toBe(`Starting\n${ServerMessages.ready}`);
  expect(result.locked).toBe(false);
});

test.each([{ chunks: [] }, { chunks: ["Titan is listening"] }])(
  "rejects ended output without the complete readiness message: %j",
  async ({ chunks }) => {
    const source = readinessStream(chunks);
    await expect(readServerReady(source)).rejects.toThrow("before readiness");
    expect(source.locked).toBe(false);
  },
);

test.each([1, 2])("rejects readiness output over its bound by %s bytes", async (extra) => {
  const source = readinessStream(["x".repeat(DeliverySettings.readinessBytes + extra)]);
  await expect(readServerReady(source)).rejects.toBeInstanceOf(RangeError);
  expect(source.locked).toBe(false);
});
