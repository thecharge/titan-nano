import { expect, test } from "bun:test";
import { sdkClose } from "../../factories/sdk-close.ts";

test.each(["events", "watch"])(
  "aborts the request before waiting for a stalled stream close: %s",
  async (mode) => {
    const result = await sdkClose(mode);
    expect(result.event).toBe("1");
    expect(result.aborted).toBe(true);
    expect(result.locked).toBe(false);
    expect(result.elapsed).toBeLessThan(500);
  },
);
