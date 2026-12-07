import { expect, test } from "bun:test";
import { blockedAccessRead } from "../../factories/access-races.ts";

test.each(["first blocked read", "second blocked read"])(
  "cancels a blocked sign-in read without owner fallback: %s",
  async (label) => {
    const result = await blockedAccessRead(label);
    expect(result).toMatchObject({
      status: 500,
      body: { error: "INTERNAL_ERROR" },
      recovered: 200,
    });
    expect(result.elapsed).toBeGreaterThanOrEqual(4500);
    expect(result.elapsed).toBeLessThan(6500);
  },
  30000,
);
