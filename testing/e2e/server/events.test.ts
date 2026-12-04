import { afterAll, beforeAll, expect, test } from "bun:test";
import { EventSettings } from "@titan/constants";
import { ReadEventsSchema } from "@titan/types";
import { stageGuide } from "../../factories/documentation.ts";
import {
  eventReplay,
  eventStream,
  hiddenEvents,
  invalidEventCursors,
  replayFrame,
  restartedEvents,
  revokedStream,
  streamCapacity,
} from "../../factories/events.ts";
import { serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(["api", "mcp"])("replays later committed events through %s", async (transport) => {
  const { created, page, repeated } = await eventReplay(fixture, transport);
  expect(page.events.map((event) => event.entryId)).toEqual([created.id]);
  expect(repeated.events).toEqual([]);
  expect(repeated.cursor).toBe(page.cursor);
});

test.each(["First streamed skill", "Second streamed skill"])(
  "streams a retained event: %s",
  async (title) => {
    const { created, media, frame } = await replayFrame(fixture, title);
    expect(media).toBe(EventSettings.media);
    expect(frame).toContain(created.id);
    expect(frame).toContain("event: catalog");
  },
);

test.each(invalidEventCursors)(
  "refuses malformed or overflowing replay cursors: %s",
  async (cursor) => {
    expect(ReadEventsSchema.safeParse({ after: cursor }).success).toBe(false);
    const response = await eventStream(fixture, cursor);
    expect(response.status).toBe(400);
  },
);

test.each(["First revoked stream", "Second revoked stream"])(
  "stops a stream after access is revoked: %s",
  async () => {
    const result = await revokedStream(fixture);
    expect(result.ended).toBe(true);
    expect(result.output).toContain("STREAM_CLOSED");
  },
);

test.each(["user", "workspace"])(
  "keeps private event metadata within its scope: %s",
  async (scope) => {
    const { created, page } = await hiddenEvents(fixture, scope);
    expect(page.events.some((event) => event.entryId === created.id)).toBe(false);
  },
);

test.each(["First replay after restart", "Second replay after restart"])(
  "replays after a server restart: %s",
  async (title) => {
    const { created, page } = await restartedEvents(fixture, title);
    expect(page.events.map((event) => event.entryId)).toEqual([created.id]);
  },
);

test("records catalog replay and revoked stream evidence", async () => {
  const { created, page } = await restartedEvents(fixture, "Documented retained event");
  expect(page.events.map((event) => event.entryId)).toEqual([created.id]);
  const revoked = await revokedStream(fixture);
  expect(revoked.ended).toBe(true);
  expect(revoked.output).toContain("STREAM_CLOSED");
  await stageGuide("catalog-event-replay", [
    "A catalog event remained readable after a server restart with the same PostgreSQL database.",
    "",
    "An open SSE connection closed after its member lost access.",
    "",
    "This run used synthetic local data. It did not qualify distributed authentication or conversation messaging.",
  ]);
});

test.each(["First capacity cycle", "Second capacity cycle"])(
  "bounds streams and releases cancelled capacity: %s",
  async () => {
    const result = await streamCapacity(fixture);
    expect(result.accepted).toBe(EventSettings.maximumStreams);
    expect(result.refused).toBe(503);
    expect(result.replacement).toBe(200);
  },
);
