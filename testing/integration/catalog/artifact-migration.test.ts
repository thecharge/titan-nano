import { expect, test } from "bun:test";
import { nativeArtifactMigration } from "../../factories/artifact-migration.ts";

test.each(["first", "repeat"])(
  "adds artifact records without rewriting saved work: %s",
  async (mode) => {
    await expect(nativeArtifactMigration(mode)).resolves.toEqual({
      failure: null,
      rollback: true,
      partialTables: [],
      retained: true,
      unchangedRecords: true,
      unchangedHistory: true,
      versions: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
      ],
    });
  },
);

test.each(["root", "revision"])(
  "rolls back artifact migration conflicts before retry: %s",
  async (mode) => {
    await expect(nativeArtifactMigration(mode)).resolves.toMatchObject({
      failure: { errno: "42P07" },
      rollback: true,
      partialTables: [`titan_artifact_${mode}`],
      retained: true,
      unchangedRecords: true,
      unchangedHistory: true,
      versions: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
      ],
    });
  },
);

test.each(["first", "repeat"])(
  "upgrades an existing artifact index without rewriting history: %s",
  async (mode) => {
    await expect(nativeArtifactMigration(mode, 10)).resolves.toMatchObject({
      failure: null,
      rollback: true,
      partialTables: [],
      retained: true,
      unchangedRecords: true,
      unchangedHistory: true,
      versions: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
      ],
    });
  },
);
test.each([
  { mode: "request", table: "titan_artifact_root_request" },
  { mode: "request-view", table: "titan_artifact_root_request" },
])("rolls back registration migration conflicts before retry: $mode", async ({ mode, table }) => {
  await expect(nativeArtifactMigration(mode, 10)).resolves.toMatchObject({
    failure: { errno: "42P07" },
    rollback: true,
    partialTables: [table],
    retained: true,
    unchangedRecords: true,
    unchangedHistory: true,
    versions: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24,
    ],
  });
});
