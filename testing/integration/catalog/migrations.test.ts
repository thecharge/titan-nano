import { expect, test } from "bun:test";
import {
  blockedMigration,
  isolatedMigration,
  upgradeWriterMigration,
} from "../../factories/migrations.ts";

test.each(["first", "repeat"])(
  "adds writer grants without changing older records: %s",
  async () => {
    expect(await upgradeWriterMigration()).toEqual({
      preservedMigrations: true,
      preservedRecord: true,
      versions: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
      ],
      absentWriterDefault: true,
    });
  },
);

test.each(["fresh", "repeat"])("initializes a separate schema and reopens it: %s", async (mode) => {
  const result = await isolatedMigration(mode);
  expect(result.failed).toBe(false);
  expect(result.recovered).toEqual(result.tables);
  expect(result.tables).toContain("titan_settings_revision");
  expect(result.tables).toContain("titan_run");
  expect(result.migrations.map((row) => row.version)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
  ]);
});
test.each(["advisory", "table"])(
  "bounds a blocked migration and recovers after the lock is released: %s",
  async (mode) => {
    const result = await blockedMigration(mode);
    expect(result.failure).toMatchObject({
      code: "ERR_POSTGRES_SERVER_ERROR",
      errno: "55P03",
    });
    expect(result.elapsed).toBeGreaterThanOrEqual(4500);
    expect(result.elapsed).toBeLessThan(15000);
    expect(result.after).toEqual(result.before);
  },
  20000,
);
test.each(["first", "second"])("does not rebuild current tables during a restart: %s", async () => {
  const result = await blockedMigration("current");
  expect(result.failure).toBeNull();
  expect(result.elapsed).toBeLessThan(4000);
  expect(result.after).toEqual(result.before);
});
test.each(["first", "second"])("rolls back a failed schema change before retry: %s", async () => {
  const result = await isolatedMigration("failure");
  expect(result.failed).toBe(true);
  expect(result.tables).toEqual(["titan_run"]);
  expect(result.recovered).toContain("titan_workspace");
  expect(result.recovered).toContain("titan_settings_revision");
  expect(result.recovered).toContain("titan_run_request");
});
