import { afterAll, beforeAll, expect, test } from "bun:test";
import {
  authoringInteraction,
  interactionGuideBrowser,
  liveInteraction,
  pickerInteraction,
} from "../../factories/browser-process.ts";
import { authoringCases, liveCases, pickerCases } from "../../factories/dashboard-interactions.ts";
import { nativeDashboardProcess } from "../../factories/dashboard-process.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
let native: Awaited<ReturnType<typeof nativeDashboardProcess>>;
beforeAll(async () => {
  fixture = await serverFixture();
  await fixture.server.stop(true);
  native = await nativeDashboardProcess(fixture.identity);
});
afterAll(async () => {
  await native.stop();
  await fixture.telemetry.shutdown();
  await fixture.database.close();
});

test.each(authoringCases)(
  "edits and previews a draft with menu controls: $mode",
  async ({ mode, preview, source, removed }) => {
    const result = await authoringInteraction(native.url, mode);
    expect(result.initiallyCollapsed).toBe(true);
    expect(result.removed).toBe(removed);
    expect(result.closed).toBe(true);
    expect(result.opened).toBe("true");
    expect(result.width).toBe(true);
    expect(result.links).toBe(0);
    expect(result.scripts).toBe(0);
    expect(result.preview).toMatch(preview);
    expect(result.source).toMatch(source);
  },
  20000,
);

test.each(pickerCases)(
  "searches and pages a pinned item picker: $mode",
  async ({ mode, first, second, status, id }) => {
    const result = await pickerInteraction(native.url, mode);
    expect(result.nextDisabled).toBe(true);
    expect(result.first).toBe(first);
    expect(result.second).toBe(second);
    expect(result.status).toMatch(status);
    expect(result.pinnedId).toBe(result.selectedId);
    expect(result.pinnedId).toMatch(id);
  },
  20000,
);

test.each(liveCases)(
  "shows actual SSE connection and recovery state: $mode",
  async ({ mode, requests, next, status, cursor, time }) => {
    const result = await liveInteraction(native.url, mode);
    expect(result.requests).toBe(requests);
    expect(result.cursors[1]).toBe(next);
    expect(result.status).toMatch(status);
    expect(result.cursor ?? "").toMatch(cursor);
    expect(result.time ?? "").toMatch(time);
  },
  20000,
);

test("generates the interaction guide from checked browser journeys", async () => {
  const author = await authoringInteraction(native.url, "skill");
  const picker = await pickerInteraction(native.url, "persona");
  const live = await liveInteraction(native.url, "connected");
  expect(author.preview).toContain("<strong>");
  expect(picker.second).toBe(1);
  expect(live.cursor).toMatch(/^[1-9][0-9]*$/);
  await stageGuide("dashboard-interactions", [
    "Chrome edited a Markdown skill and drew its formatted draft before saving.",
    "The browser read two pages of saved personas and pinned a selected version in workflow JSON.",
    "A real PostgreSQL catalog change reached the dashboard through the same SSE operation used by the SDK.",
    "Fault tests injected a broken stream and denied access. They do not prove multiplayer execution or federation.",
  ]);
  const guide = await interactionGuideBrowser(native.url);
  expect(guide.body).toContain("Edit drafts and read live changes");
  expect(guide.diagrams).toBe(1);
  expect(guide.images).toEqual([true]);
  expect(guide.code).toBeGreaterThan(0);
  expect(guide.errors).toEqual([]);
}, 20000);
