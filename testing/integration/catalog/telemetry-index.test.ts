import { expect, test } from "bun:test";
import { telemetryIndexMigration } from "../../factories/migrations.ts";

test.each(["upgrade", "repeat"])(
  "indexes stored telemetry without rewriting it: %s",
  async (mode) => {
    const result = await telemetryIndexMigration(mode);
    expect(result.failure).toBeNull();
    expect(result.preservedMigrations).toBe(true);
    expect(result.preservedRecords).toBe(true);
    expect(result.versions).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    ]);
    expect(result.index).toHaveLength(1);
    expect(result.index[0]).toContain("(workspace_id, sequence)");
  },
);

test.each([
  { mode: "collision", errno: "42P07" },
  { mode: "blocked", errno: "55P03" },
])(
  "rolls back a failed telemetry index and retries: $mode",
  async ({ mode, errno }) => {
    const result = await telemetryIndexMigration(mode);
    expect(result.failure).toMatchObject({ errno });
    expect(result.unchangedAfterFailure).toBe(true);
    expect(result.preservedMigrations).toBe(true);
    expect(result.preservedRecords).toBe(true);
    expect(result.versions).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    ]);
    expect(result.index).toHaveLength(1);
    expect(result.index[0]).toContain("(workspace_id, sequence)");
  },
  15000,
);
