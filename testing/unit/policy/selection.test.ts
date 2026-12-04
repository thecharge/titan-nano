import { expect, test } from "bun:test";
import { selectionFixture } from "../../factories/selection.ts";

test.each([{ selected: ["testing/unit"] }, { selected: ["testing/unit/case.test.ts"] }])(
  "selects only the requested tier or file: %#",
  async ({ selected }) => {
    expect(await selectionFixture(selected)).toEqual(["./testing/unit/case.test.ts"]);
  },
);

test.each([
  { selected: [] },
  { selected: ["testing/unit", "testing/unit", "testing/e2e", "testing/integration"] },
])("bounds and deduplicates the complete tier selection: %#", async ({ selected }) => {
  expect((await selectionFixture(selected)).length).toBe(3);
});

test.each([
  { selected: ["../outside"] },
  { selected: ["testing/missing"] },
  { selected: ["testing/unit/missing.test.ts"] },
  { selected: ["packages"] },
])("refuses a missing or out-of-tier selection: %#", async ({ selected }) => {
  await expect(selectionFixture(selected)).rejects.toBeInstanceOf(Error);
});

test.each([{ max_files: 1 }, { max_entries: 1 }])(
  "refuses an inventory over its configured limit: %j",
  async (limits) => {
    await expect(selectionFixture([], limits)).rejects.toBeInstanceOf(Error);
  },
);

test.each([{ selected: [] }, { selected: ["testing/unit"] }])(
  "refuses symbolic test files: %#",
  async ({ selected }) => {
    await expect(selectionFixture(selected, {}, true)).rejects.toBeInstanceOf(Error);
  },
);
