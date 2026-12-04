import { expect, test } from "bun:test";
import { stageGuide } from "../../factories/documentation.ts";
import {
  dependencyPrivacy,
  duplicateItems,
  foreignDeduplication,
  itemPrivacy,
  privacyAuthoring,
  privateContents,
} from "../../factories/item-privacy.ts";

test.each(privateContents)(
  "keeps private items and history out of other user sessions: $kind",
  async (content) => {
    const result = await itemPrivacy(content);
    expect(result.hidden).toBe(404);
    expect(result.initialList).toEqual([]);
    expect(result.initialEvents).toEqual([]);
    expect(result.visible).toBe(true);
    expect(result.old).toBe(404);
    expect(result.forbiddenWrite).toBe(404);
    expect(result.revoked).toBe(404);
    expect(result.revokedMcp).toBe(true);
    expect(result.events).toEqual([]);
    expect(result.list).toEqual([]);
  },
);

test.each(["enabled", "repeat"])("reuses exact content only when requested: %s", async (mode) => {
  expect(await duplicateItems(mode)).toEqual({ equal: true, replay: true, count: 1, events: 1 });
});

test.each(["disabled", "other-project"])(
  "keeps separate records when requested or in separate projects: %s",
  async (mode) => {
    expect(await duplicateItems(mode)).toEqual({
      equal: false,
      replay: true,
      count: mode === "disabled" ? 2 : 1,
      events: 2,
    });
  },
);

test.each(["saved", "second"])("saves named privacy controls in the browser: %s", async (mode) => {
  const saved = await privacyAuthoring(mode);
  expect(saved.result.status).toBe(303);
  expect(saved.result.payload.deduplicate).toBe(true);
  expect(saved.result.payload.content.access.readers).toHaveLength(1);
  expect(saved.access).toEqual(saved.result.payload.content.access);
});

test.each(["duplicate-reader", "invalid-project"])(
  "rejects invalid privacy edits in the browser: %s",
  async (mode) => {
    const saved = await privacyAuthoring(mode);
    expect(saved.result.status).toBe(400);
    expect(saved.records).toEqual([]);
  },
);

test.each(["owner", "shared"])("allows readable pinned skills: %s", async (mode) => {
  expect(await dependencyPrivacy(mode)).toEqual({ allowed: true, error: null });
});

test.each(["private", "revoked"])("hides unreadable pinned skills: %s", async (mode) => {
  const result = await dependencyPrivacy(mode);
  expect(result.allowed).toBe(false);
  expect(result.error).toContain("A linked item is missing");
});

test.each(["first", "second"])(
  "keeps duplicate checks private and concurrent imports stable: %s",
  async () => {
    expect(await foreignDeduplication()).toEqual({ private: true, concurrent: true, own: 2 });
  },
);

test("writes the checked private-item guide", async () => {
  await stageGuide("private-catalog-items", [
    "All four catalog types were private by default.",
    "HTTP, MCP, SDK, history, and event checks passed with two identities.",
    "Exact deduplication reused one record and one event. Different project tags stayed separate.",
    "These tests used two local sessions and real PostgreSQL. They did not qualify remote authentication or project membership.",
  ]);
});
