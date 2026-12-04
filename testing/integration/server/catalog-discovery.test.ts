import { expect, test } from "bun:test";
import { discoverLinkedSkill } from "../../factories/catalog-discovery.ts";

test.each(["first", "second"])(
  "finds a pinned skill through API search and MCP discovery: %s",
  async (mode) => {
    const result = await discoverLinkedSkill(mode);
    expect(result.status).toBe(200);
    expect(result.api).toHaveLength(1);
    expect(result.mcp).toEqual(result.api);
  },
);
test.each(["missing-id", "missing-revision"])(
  "refuses unresolved linked skills before discovery: %s",
  async (mode) => {
    const result = await discoverLinkedSkill(mode);
    expect(result.status).toBe(409);
    expect(result.api).toEqual([]);
  },
);
