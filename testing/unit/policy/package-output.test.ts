import { expect, test } from "bun:test";
import { PackageOutputSettings } from "@titan/constants";
import { inheritedOutputFixture, outputFixture } from "../../factories/package-output.ts";

test.each(["First output", "Second output"])(
  "returns bounded command output: %s",
  async (value) => {
    expect(
      (await outputFixture(`await Bun.write(Bun.stdout, ${JSON.stringify(value)})`)).toString(),
    ).toBe(value);
  },
);

test.each([1, 2])("refuses an unsuccessful command: %s", async (code) => {
  await expect(outputFixture(`process.exit(${code})`)).rejects.toThrow(
    "The package command failed.",
  );
});

test.each([1, 2])("terminates output that exceeds its limit: %s", async (limit) => {
  await expect(
    outputFixture("await Bun.write(Bun.stdout, 'large output')", { maximum_bytes: limit }),
  ).rejects.toBeInstanceOf(RangeError);
});

test.each([50, 100])("terminates a command after its deadline: %s ms", async (timeout) => {
  await expect(outputFixture("await Bun.sleep(2000)", { timeout_ms: timeout })).rejects.toThrow(
    "The package command exceeded its time limit.",
  );
});

test.each([1048577, 2097152])(
  "captures an explicitly bounded server-sized output: %s",
  async (limit) => {
    expect(
      (
        await outputFixture(`await Bun.write(Bun.stdout, 'x'.repeat(${limit}))`, {
          maximum_bytes: limit,
        })
      ).byteLength,
    ).toBe(limit);
  },
);

test.each([PackageOutputSettings.maximumAllowedBytes + 1, Number.POSITIVE_INFINITY])(
  "rejects output limits above the absolute cap: %s",
  async (limit) => {
    await expect(outputFixture("process.exit(0)", { maximum_bytes: limit })).rejects.toThrow();
  },
);

test.each([100, 150])(
  "enforces the read deadline when a descendant holds stdout: %s ms",
  async (timeout) => {
    const result = await inheritedOutputFixture(timeout);
    expect(result.message).toBe("The package command exceeded its time limit.");
    expect(result.elapsed).toBeLessThan(1500);
  },
);
