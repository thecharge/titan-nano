import { expect, test } from "bun:test";
import { ErrorCode } from "@titan/constants";
import {
  artifactMetadataService,
  artifactRootService,
  refusedArtifactService,
  refusedRootService,
} from "../../factories/artifact-service.ts";

const journeys = [
  { transport: "api", scope: "user" },
  { transport: "api", scope: "project" },
  { transport: "mcp", scope: "user" },
  { transport: "mcp", scope: "project" },
  { transport: "sdk", scope: "user" },
  { transport: "sdk", scope: "project" },
];
test.each(journeys)(
  "registers checked folders through $transport in $scope scope",
  async ({ transport, scope }) => {
    const result = await artifactRootService(transport, scope);
    expect(result).toMatchObject({ same: true, scope, active: true, privateLocation: false });
    expect(result.roots).toEqual([result.id]);
  },
);
test.each(journeys)(
  "reads seeded metadata through $transport in $scope scope",
  async ({ transport, scope }) => {
    const result = await artifactMetadataService(transport, scope);
    expect(result).toMatchObject({
      read: true,
      checksum: true,
      bytes: 4,
      privateLocation: false,
      privateObject: false,
    });
    expect(result.listed).toEqual([result.id]);
  },
);
test.each([
  { transport: "api", mode: "reader", code: ErrorCode.denied },
  { transport: "api", mode: "editor", code: ErrorCode.denied },
  { transport: "mcp", mode: "reader", code: ErrorCode.denied },
  { transport: "mcp", mode: "editor", code: ErrorCode.denied },
  { transport: "sdk", mode: "reader", code: ErrorCode.denied },
  { transport: "sdk", mode: "editor", code: ErrorCode.denied },
  { transport: "api", mode: "missing", code: ErrorCode.invalid },
  { transport: "api", mode: "linked", code: ErrorCode.invalid },
  { transport: "mcp", mode: "missing", code: ErrorCode.invalid },
  { transport: "mcp", mode: "linked", code: ErrorCode.invalid },
  { transport: "sdk", mode: "missing", code: ErrorCode.invalid },
  { transport: "sdk", mode: "linked", code: ErrorCode.invalid },
  { transport: "api", mode: "changed-key", code: ErrorCode.conflict },
  { transport: "mcp", mode: "changed-key", code: ErrorCode.conflict },
  { transport: "sdk", mode: "changed-key", code: ErrorCode.conflict },
])("refuses root registration through $transport for $mode", async ({ transport, mode, code }) => {
  await expect(refusedRootService(transport, mode)).resolves.toEqual({
    refused: true,
    code,
    privateLocation: false,
  });
});

test.each([
  { transport: "api", scope: "user", mode: "peer" },
  { transport: "api", scope: "user", mode: "project-context" },
  { transport: "mcp", scope: "user", mode: "peer" },
  { transport: "mcp", scope: "user", mode: "project-context" },
  { transport: "sdk", scope: "user", mode: "peer" },
  { transport: "sdk", scope: "user", mode: "project-context" },
  { transport: "api", scope: "project", mode: "unselected" },
  { transport: "api", scope: "project", mode: "removed" },
  { transport: "mcp", scope: "project", mode: "unselected" },
  { transport: "mcp", scope: "project", mode: "removed" },
  { transport: "sdk", scope: "project", mode: "unselected" },
  { transport: "sdk", scope: "project", mode: "removed" },
])(
  "hides scoped artifact facts through $transport for $scope $mode",
  async ({ transport, scope, mode }) => {
    await expect(refusedArtifactService(transport, scope, mode)).resolves.toEqual({
      codes: [ErrorCode.missing, ErrorCode.missing, ErrorCode.missing],
      roots: 0,
      files: 0,
      privateLocation: false,
    });
  },
);
