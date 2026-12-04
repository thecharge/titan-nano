import { afterAll, beforeAll, expect, test } from "bun:test";
import { scopedCatalog } from "../../factories/catalog-filters.ts";
import { serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture.server.stop(true);
  await fixture.telemetry.shutdown();
  await fixture.database.close();
});

test.each(["user", "project"])(
  "keeps scope and paging identical through API and MCP: %s",
  async (scope) => {
    const result = await scopedCatalog(fixture, scope);
    expect(result.status).toBe(200);
    expect(result.mcp).toEqual(result.page);
    expect(result.records).toHaveLength(1);
    expect(result.records[0]?.content).toMatchObject({ kind: "knowledge", scope });
    expect(result.next).toEqual([]);
  },
);

test.each(["all", "public"])(
  "refuses an unregistered knowledge scope through both transports: %s",
  async (scope) => {
    const result = await scopedCatalog(fixture, scope);
    expect(result.status).toBe(400);
    expect(result.error).toBe(true);
    expect(result.records).toEqual([]);
  },
);
