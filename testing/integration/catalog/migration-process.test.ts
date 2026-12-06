import { expect, test } from "bun:test";
import { migrationProcess } from "../../factories/migration-process.ts";

test.each(["fresh", "repeat"])("commits migrations in a separate process: %s", async (mode) => {
  const result = await migrationProcess(mode);
  expect(result.code).toBe(0);
  expect(result.tables).toContain("titan_schema_migration");
  expect(result.tables).toContain("titan_workspace");
  expect(result.migrations.map((row) => row.version)).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
  ]);
});

test.each(["SIGTERM", "SIGKILL"])(
  "recovers after a migration process is stopped: %s",
  async (mode) => {
    const result = await migrationProcess(mode);
    expect(result.code).not.toBe(0);
    expect(result.tables).toEqual(["titan_catalog"]);
    expect(result.migrations.map((row) => row.version)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    ]);
  },
);
