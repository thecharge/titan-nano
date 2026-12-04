import { expect, test } from "bun:test";
import { spellingLimitCases, spellingScan, spellingScanCases } from "../../factories/spelling.ts";

test.each(spellingScanCases)(
  "checks source files and keeps private state unread: $path $included",
  async ({ path, body, included, error }) => {
    const result = await spellingScan(path, body);
    expect(result.error).toBe(error);
    expect(result.files.includes(path)).toBe(included);
  },
);

test.each(spellingLimitCases)(
  "bounds source scanning before invoking the checker: %#",
  async ({ limits, error }) => {
    const result = await spellingScan("apps/server/Dockerfile", "FROM scratch", limits);
    expect(result.error).toBe(error);
  },
);
