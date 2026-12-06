import { expect, test } from "bun:test";
import { ErrorCode } from "@titan/constants";
import { artifactRootService, refusedRootService } from "../../factories/artifact-service.ts";

test.each([
  { transport: "api", scope: "user" },
  { transport: "mcp", scope: "project" },
])("accepts checked artifact folders: $transport $scope", async ({ transport, scope }) => {
  await expect(artifactRootService(transport, scope)).resolves.toMatchObject({
    same: true,
    active: true,
    scope,
    privateLocation: false,
  });
});
test.each([
  { transport: "sdk", mode: "missing" },
  { transport: "mcp", mode: "linked" },
])(
  "refuses unsafe artifact folders with a typed result: $transport $mode",
  async ({ transport, mode }) => {
    await expect(refusedRootService(transport, mode)).resolves.toEqual({
      refused: true,
      code: ErrorCode.invalid,
      privateLocation: false,
    });
  },
);
