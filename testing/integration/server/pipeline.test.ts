import { expect, test } from "bun:test";
import {
  pipelineAccess,
  pipelineAccessCases,
  pipelineStreamCases,
} from "../../factories/pipeline.ts";

test.each(pipelineAccessCases)(
  "checks current access before input fields: $role $operation",
  async ({ role, operation, input, status }) => {
    expect(await pipelineAccess(role, operation, input)).toBe(status);
  },
);

test.each(pipelineStreamCases)(
  "checks stream access before cursor fields: $role $operation",
  async ({ role, operation, input, status }) => {
    expect(await pipelineAccess(role, operation, input, true)).toBe(status);
  },
);
