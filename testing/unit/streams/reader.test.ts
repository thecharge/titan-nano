import { afterAll, beforeAll, expect, test } from "bun:test";
import { FileSettings } from "@titan/constants";
import { readFileBytes } from "@titan/streams";
import { fileFixture, removeFileFixture } from "../../factories/files.ts";

let fixture: Awaited<ReturnType<typeof fileFixture>>;

beforeAll(async () => {
  fixture = await fileFixture();
});
afterAll(async () => {
  await removeFileFixture(fixture.root);
});

test.each([4, 8])("reads a file within its byte limit: %s", async (limit) => {
  expect((await readFileBytes(fixture.file, limit)).toString()).toBe("abcd");
});

test.each([1, 2])(
  "refuses an oversized file without returning truncated source: %s",
  async (limit) => {
    await expect(readFileBytes(fixture.file, limit)).rejects.toBeInstanceOf(RangeError);
  },
);

test.each([0, FileSettings.maximumBytes + 1])("rejects unsafe read limits: %s", async (limit) => {
  await expect(readFileBytes(fixture.file, limit)).rejects.toBeInstanceOf(RangeError);
});

test.each(["root", "link"] as const)("rejects non-file or linked input: %s", async (key) => {
  await expect(readFileBytes(fixture[key], 8)).rejects.toBeInstanceOf(RangeError);
});
