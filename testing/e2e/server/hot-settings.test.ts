import { expect, test } from "bun:test";
import { activeStreamSettings } from "../../factories/hot-settings.ts";

test.each(["api", "mcp", "sdk"])(
  "changes an open stream interval without reconnecting through %s",
  async (transport) => {
    const result = await activeStreamSettings(transport);
    expect(result.first).toContain(": keepalive");
    expect(result.next).toContain(": keepalive");
    expect(result.elapsed).toBeLessThan(2500);
    expect(result.current.revision).toBe(result.saved.revision + 1);
    expect(result.current.values.eventPollMs).toBe(250);
    expect(result.change).toBe(result.current.revision);
  },
  10000,
);
test.each([
  { mode: "invalid", status: 400 },
  { mode: "stale", status: 409 },
])("keeps an active stream after a rejected change: $mode", async ({ mode, status }) => {
  const result = await activeStreamSettings("api", mode);
  expect(result.change).toBe(status);
  expect(result.next).toContain(": keepalive");
  expect(result.current.revision).toBe(result.saved.revision);
  expect(result.current.values).toEqual(result.saved.values);
});
