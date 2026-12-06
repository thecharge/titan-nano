import { expect, test } from "bun:test";
import { nativeProjectMigration } from "../../factories/project-migration.ts";

test.each(["private", "project", "shared"])(
  "keeps existing items and migration history: %s",
  async (mode) => {
    const result = await nativeProjectMigration(mode);
    expect(result).toMatchObject({
      failure: null,
      rollback: true,
      preserved: true,
      migrations: true,
      retained: true,
      projects: mode === "private" ? 0 : 1,
      privateHidden: mode !== "private",
      shared: mode === "shared",
    });
    expect(result.versions).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    ]);
  },
);

test.each([
  { mode: "collision", errno: "42P07" },
  { mode: "missing-owner", errno: "P0001" },
])("rolls back project migration and allows a checked retry: $mode", async ({ mode, errno }) => {
  const result = await nativeProjectMigration(mode);
  expect(result.failure).toMatchObject({ errno });
  expect(result).toMatchObject({
    rollback: true,
    preserved: true,
    migrations: true,
    retained: true,
    projects: 1,
    privateHidden: true,
  });
  expect(result.versions).toEqual([
    1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
  ]);
});

test.each(["private-run", "project-run", "mixed-run"])(
  "keeps saved run bytes and safely recovers old work: %s",
  async (mode) => {
    const result = await nativeProjectMigration(mode);
    expect(result).toMatchObject({
      failure: null,
      rollback: true,
      preserved: true,
      migrations: true,
      runsPreserved: true,
      runRead: mode !== "mixed-run",
      runStopped: true,
    });
  },
);
