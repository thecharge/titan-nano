import { afterAll, beforeAll, expect, test } from "bun:test";
import { ErrorCode } from "@titan/constants";
import { serverFixture } from "../../factories/server.ts";
import {
  malformedCatalogWrite,
  nonSkillContents,
  nonSkillRead,
} from "../../factories/skill-boundaries.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(nonSkillContents)(
  "refuses to read $kind as a skill through API and MCP",
  async (content) => {
    const result = await nonSkillRead(fixture, content);
    expect(result.status).toBe(404);
    expect(result.body).toEqual({ error: ErrorCode.missing });
    expect(result.mcp.isError).toBe(true);
    expect(result.mcp.structuredContent).toBeUndefined();
  },
);

test.each(["{", '{"requestKey":'])(
  "refuses malformed catalog JSON without a write: %s",
  async (body) => {
    const result = await malformedCatalogWrite(fixture, body);
    expect(result).toEqual({ status: 400, body: { error: ErrorCode.invalid }, unchanged: true });
  },
);
