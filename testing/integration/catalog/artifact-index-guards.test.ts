import { expect, test } from "bun:test";
import { ErrorCode } from "@titan/constants";
import {
  artifactIndexConstraint,
  artifactIndexJourney,
  refusedArtifactIndex,
} from "../../factories/artifact-index.ts";

test.each(["user", "project"])("keeps authorized index reads: %s", async (scope) => {
  await expect(artifactIndexJourney(scope, false)).resolves.toMatchObject({
    root: true,
    record: true,
    revision: true,
    privateLocation: false,
    privateObject: false,
  });
});

test.each([
  { scope: "user", mode: "peer", operation: "root", error: ErrorCode.missing },
  { scope: "project", mode: "removed", operation: "list", error: null },
  { scope: "user", mode: "peer", operation: "revision", error: ErrorCode.missing },
  { scope: "project", mode: "archived", operation: "revision", error: ErrorCode.missing },
])(
  "checks current access on every index path: $scope $mode $operation",
  async ({ scope, mode, operation, error }) => {
    await expect(refusedArtifactIndex(scope, mode, operation)).resolves.toEqual({
      invisible: true,
      error,
    });
  },
);

test.each(["publication", "current"])(
  "retains consistent publication after refused change: %s",
  async (mode) => {
    await expect(artifactIndexConstraint(mode)).resolves.toMatchObject({
      failure: { errno: "23503" },
      retained: true,
    });
  },
);
