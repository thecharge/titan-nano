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
import {
  itemWriterJourney,
  refusedWriterEdit,
  writerArchiveJourney,
  writerCases,
  writerDashboardJourney,
} from "../../factories/item-writers.ts";

test.each(writerCases)(
  "archives $kind and checks a $mode reply against current roles",
  async ({ content, mode }) => {
    expect(await writerArchiveJourney(content, mode)).toEqual({
      state: "retired",
      replay: true,
      owner: true,
      denied: 403,
      listed: 0,
    });
  },
);

test.each(["wide", "narrow"])(
  "edits another author's shared item in the dashboard: %s",
  async (mode) => {
    expect(await writerDashboardJourney(mode)).toEqual({
      status: 303,
      fits: true,
      revision: 3,
      title: "Edited by a shared writer",
    });
  },
);

test.each(["sharing", "project"])("refuses a writer's dashboard grant change: %s", async (mode) => {
  expect(await writerDashboardJourney(mode)).toMatchObject({ status: 403, revision: 2 });
});

test.each(writerCases)(
  "edits $kind through $mode with a current writer grant",
  async ({ content, mode }) => {
    expect(await itemWriterJourney(content, mode)).toEqual({
      old: 404,
      visible: true,
      revision: 3,
      author: true,
      ownerRead: true,
      replay: true,
      retainedKnowledgeOwner: true,
      deniedReplay: 404,
      deniedRead: 404,
      hiddenEvents: [],
      readerRead: 200,
      readerReplay: 404,
    });
  },
);

test.each(["reader-role", "sharing", "project", "knowledge-owner"])(
  "refuses a writer change without permission: %s",
  async (mode) => {
    expect(await refusedWriterEdit(mode)).toEqual({ status: 403, unchanged: true });
  },
);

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

test.each(["writer-saved", "writer-repeat"])(
  "saves a named writer field in the browser: %s",
  async (mode) => {
    const saved = await privacyAuthoring(mode);
    expect(saved.result.status).toBe(303);
    expect(saved.result.payload.content.access.writers).toHaveLength(1);
    expect(saved.result.payload.content.access.readers).toEqual([]);
    expect(saved.access).toEqual(saved.result.payload.content.access);
  },
);

test.each(["duplicate-writer", "invalid-writer"])(
  "refuses an invalid writer field in the browser: %s",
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
    "Knowledge, skills, personas, workflows, scripts, templates, and components kept unshared versions private.",
    "Current writers edited all seven types through HTTP, MCP, and SDK. Their first author and knowledge owner stayed unchanged.",
    "Writer edits, archives, repeated requests, and removed grants passed current-role checks. A reader could not replay an earlier write.",
    "Wide and narrow dashboard journeys edited another author's shared item. Sharing and project changes by writers were refused.",
    "HTTP, MCP, SDK, history, and event checks passed with two identities.",
    "Exact deduplication reused one record and one event. Different project tags stayed separate.",
    "These tests used two local sessions and real PostgreSQL. They did not qualify remote authentication or project membership.",
  ]);
});
