import { expect, test } from "bun:test";
import {
  pipelineAccess,
  pipelineAccessCases,
  pipelineDiscoveryAccess,
  pipelineDiscoveryCases,
  pipelineDiscoveryQuota,
  pipelineStreamCases,
} from "../../factories/pipeline.ts";

test.each(pipelineAccessCases)(
  "checks current access before input fields: $role $operation",
  async ({ role, operation, input, status }) => {
    expect(await pipelineAccess(role, operation, input)).toBe(status);
  },
);

test.each(pipelineDiscoveryCases)(
  "checks discovery access before query fields: $role $query",
  async ({ role, query, status }) => {
    expect(await pipelineDiscoveryAccess(role, query)).toBe(status);
  },
);

test.each([
  { query: "?limit=1", first: 200 },
  { query: "?offset=0", first: 200 },
  { query: "?limit=invalid", first: 400 },
  { query: "?offset=-1", first: 400 },
])("counts admitted discovery calls before query fields: $query", async ({ query, first }) => {
  expect(await pipelineDiscoveryQuota(query)).toEqual({ first, second: 429 });
});

test.each(pipelineStreamCases)(
  "checks stream access before cursor fields: $role $operation",
  async ({ role, operation, input, status }) => {
    expect(await pipelineAccess(role, operation, input, true)).toBe(status);
  },
);
