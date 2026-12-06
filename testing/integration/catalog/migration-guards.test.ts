import { expect, test } from "bun:test";
import { CatalogMessages } from "@titan/messages";
import { changedMigrationHistory } from "../../factories/migrations.ts";

test.each(["current", "repeat"])("keeps matching saved database changes: %s", async (mode) => {
  const result = await changedMigrationHistory(mode);
  expect(result.failure).toBeNull();
  expect(result.before.map((row) => row.version)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
  ]);
  expect(result.after).toEqual(result.before);
});

test.each(["digest", "gap", "future"])(
  "refuses changed database history without rewriting it: %s",
  async (mode) => {
    const result = await changedMigrationHistory(mode);
    expect(result.failure).toMatchObject({ message: CatalogMessages.migrationHistory });
    expect(result.after).toEqual(result.before);
  },
);
