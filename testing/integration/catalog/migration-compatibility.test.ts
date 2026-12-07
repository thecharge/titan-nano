import { expect, test } from "bun:test";
import { CatalogMessages } from "@titan/messages";
import { newerRevisionMigration } from "../../factories/migrations.ts";

test("an older revision serves a database changed only by adding structure", async () => {
  const result = await newerRevisionMigration("expand");
  expect(result.failure).toBeNull();
  expect(result.written).toBe(true);
  expect(result.after).toEqual(result.before);
  expect(result.after.at(-1)).toMatchObject({
    version: result.version,
    reader_min: result.version - 1,
  });
});

test.each(["breaking", "reader-too-high"])(
  "an older revision refuses a database changed in a breaking way: %s",
  async (mode) => {
    const result = await newerRevisionMigration(mode);
    expect(result.failure).toMatchObject({ message: CatalogMessages.migrationHistory });
    expect(result.written).toBe(false);
    expect(result.after).toEqual(result.before);
  },
);
