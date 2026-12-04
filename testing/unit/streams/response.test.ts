import { expect, test } from "bun:test";
import { readResponseBytes } from "@titan/streams";
import { abortedResponseFixture, failedResponse } from "../../factories/responses.ts";

test.each(["First failed response", "Second failed response"])(
  "releases an errored response reader: %s",
  async (message) => {
    const response = failedResponse(message);
    await expect(readResponseBytes(response, 8)).rejects.toBeInstanceOf(Error);
    expect(response.body?.locked).toBe(false);
  },
);

test.each([4, 8])("reads a bounded response: %s", async (limit) => {
  expect(new TextDecoder().decode(await readResponseBytes(new Response("abcd"), limit))).toBe(
    "abcd",
  );
});

test.each([1, 2])("refuses an oversized response: %s", async (limit) => {
  await expect(readResponseBytes(new Response("abcd"), limit)).rejects.toBeInstanceOf(RangeError);
});

test.each([0, Number.NaN])("refuses an invalid response limit: %s", async (limit) => {
  await expect(readResponseBytes(new Response("abcd"), limit)).rejects.toBeInstanceOf(RangeError);
});

test.each(["First cancelled response", "Second cancelled response"])(
  "cancels stalled reads and releases the reader: %s",
  async (message) => {
    const fixture = abortedResponseFixture(message, false);
    await expect(readResponseBytes(fixture.response, 8, fixture.signal)).rejects.toThrow(message);
    expect(fixture.response.body?.locked).toBe(false);
    expect(fixture.cancelled()).toBe(true);
  },
);

test.each(["First pre-cancelled response", "Second pre-cancelled response"])(
  "rejects an already cancelled read before locking the body: %s",
  async (message) => {
    const fixture = abortedResponseFixture(message, true);
    await expect(readResponseBytes(fixture.response, 8, fixture.signal)).rejects.toThrow(message);
    expect(fixture.response.body?.locked).toBe(false);
    expect(fixture.cancelled()).toBe(false);
  },
);

test.each(["First cancelled reader failure", "Second cancelled reader failure"])(
  "releases a reader even if cancellation fails: %s",
  async (message) => {
    const fixture = abortedResponseFixture(message, false, true);
    await expect(readResponseBytes(fixture.response, 8, fixture.signal)).rejects.toThrow(message);
    expect(fixture.response.body?.locked).toBe(false);
    expect(fixture.cancelled()).toBe(true);
  },
);
