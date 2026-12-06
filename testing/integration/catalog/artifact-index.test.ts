import { expect, test } from "bun:test";
import { ErrorCode } from "@titan/constants";
import {
  artifactIndexConstraint,
  artifactIndexJourney,
  artifactIndexPaging,
  artifactRefusalCases,
  refusedArtifactIndex,
  unavailableArtifactRevision,
} from "../../factories/artifact-index.ts";

test.each([
  { scope: "user", reopen: false },
  { scope: "user", reopen: true },
  { scope: "project", reopen: false },
  { scope: "project", reopen: true },
])(
  "retains scoped artifact facts after database reopen: $scope $reopen",
  async ({ scope, reopen }) => {
    const result = await artifactIndexJourney(scope, reopen);
    expect(result).toMatchObject({
      root: true,
      record: true,
      revision: true,
      privateLocation: false,
      privateObject: false,
    });
    expect(result.roots).toEqual([result.expectedRoot]);
    expect(result.records).toEqual([result.expectedRecord]);
  },
);

test.each(artifactRefusalCases)(
  "refuses artifact facts outside current access: $scope $mode $operation",
  async ({ scope, mode, operation, expectedError }) => {
    expect(await refusedArtifactIndex(scope, mode, operation)).toEqual({
      invisible: true,
      error: expectedError,
    });
  },
);

test.each([1, 2])("pages roots and filtered file facts without duplicates: %s", async (limit) => {
  const result = await artifactIndexPaging(limit);
  expect(result.ids).toEqual(result.expected);
  expect(result.rootCount).toBe(2);
});

test.each(["pending", "deleted"])("refuses a revision that is not ready: %s", async (state) => {
  await expect(unavailableArtifactRevision(state)).rejects.toHaveProperty(
    "code",
    ErrorCode.missing,
  );
});

test.each([
  { mode: "current", errno: "23503" },
  { mode: "publication", errno: "23503" },
  { mode: "scope", errno: "23503" },
  { mode: "checksum", errno: "23514" },
  { mode: "bytes", errno: "23514" },
  { mode: "revision-delete", errno: "23503" },
  { mode: "root-delete", errno: "23503" },
  { mode: "metadata", errno: "23514" },
  { mode: "tags", errno: "23514" },
  { mode: "owner", errno: "23514" },
])("refuses inconsistent index facts and rolls back: $mode", async ({ mode, errno }) => {
  const result = await artifactIndexConstraint(mode);
  expect(result.failure).toHaveProperty("errno", errno);
  expect(result.retained).toBe(true);
});

test.each([
  { mode: "rename", name: "Updated notes", tags: ["notes"] },
  { mode: "valid-tags", name: "Review notes", tags: ["reviewed"] },
])(
  "permits metadata changes without altering checked file facts: $mode",
  async ({ mode, name, tags }) => {
    await expect(artifactIndexConstraint(mode)).resolves.toMatchObject({
      failure: null,
      retained: true,
      record: { name, tags, state: "ready", revision: 1 },
    });
  },
);
