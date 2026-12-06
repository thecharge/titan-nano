import { expect, test } from "bun:test";
import {
  browserProjectContext,
  invalidBrowserContext,
  invalidMcpContext,
} from "../../factories/project-browser-context.ts";

test.each(["/", "/dashboard"])("keeps browser project selection separate at %s", async (path) => {
  expect(await browserProjectContext(path)).toEqual({
    status: 200,
    attributes: true,
    retained: true,
    repeated: 0,
    separate: true,
    private: null,
  });
});

test.each(["invalid", "duplicate"])(
  "refuses an ambiguous browser project context: %s",
  async (mode) => {
    expect(await invalidBrowserContext(mode)).toBe(400);
  },
);

test.each(["invalid", "duplicate", "conflict"])(
  "refuses an ambiguous MCP context: %s",
  async (mode) => {
    expect(await invalidMcpContext(mode)).toBe(400);
  },
);
