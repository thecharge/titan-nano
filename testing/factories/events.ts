import { Catalog } from "@titan/catalog";
import {
  AccessRole,
  EventSettings,
  McpToolName,
  OperationName,
  ServerSettings,
} from "@titan/constants";
import { serveLocal } from "@titan/server";
import { EventResultSchema } from "@titan/types";
import { FixtureDatabase, knowledge, skill } from "./catalog.ts";
import { api, changedGrants, mcpClient, type serverFixture } from "./server.ts";

export const invalidEventCursors = ["-1", "abc", "9223372036854775808", "01"];

export async function streamCapacity(fixture: Awaited<ReturnType<typeof serverFixture>>) {
  const before = await eventsThrough(fixture, "api");
  const streams: Awaited<ReturnType<typeof controlledEventStream>>[] = [];
  try {
    for (let index = 0; index < EventSettings.maximumStreams; index++)
      streams.push(await controlledEventStream(fixture, before.cursor));
    const refused = await eventStream(fixture, before.cursor);
    await refused.arrayBuffer();
    if (streams[0]) await cancelEventStream(streams[0]);
    const replacement = await controlledEventStream(fixture, before.cursor);
    const status = replacement.response.status;
    await cancelEventStream(replacement);
    return {
      accepted: streams.filter((response) => response.response.status === 200).length,
      refused: refused.status,
      replacement: status,
    };
  } finally {
    for (const stream of streams) await cancelEventStream(stream);
  }
}

async function cancelEventStream(stream: Awaited<ReturnType<typeof controlledEventStream>>) {
  stream.controller.abort();
  try {
    await stream.response.body?.cancel();
  } catch (error) {
    if (!(error instanceof DOMException) || error.name !== "AbortError") throw error;
  }
}

async function eventsThrough(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  transport: string,
  after = "0",
) {
  if (transport === "api")
    return EventResultSchema.parse(
      await (await api(fixture.server.url, OperationName.eventsRead, { after })).json(),
    ).result;
  const client = await mcpClient(fixture.server.url);
  try {
    return EventResultSchema.parse(
      (await client.callTool({ name: McpToolName[OperationName.eventsRead], arguments: { after } }))
        .structuredContent,
    ).result;
  } finally {
    await client.close();
  }
}

export async function eventStream(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  after: string,
  signal?: AbortSignal,
) {
  return fetch(new URL(ServerSettings.apiPrefix + OperationName.eventsRead, fixture.server.url), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: EventSettings.media,
      "last-event-id": after,
    },
    body: JSON.stringify({}),
    signal: AbortSignal.any([signal ?? AbortSignal.timeout(5000), AbortSignal.timeout(5000)]),
  });
}

export async function eventReplay(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  transport: string,
) {
  const before = await eventsThrough(fixture, "api");
  const created = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content: skill(),
  });
  const page = await eventsThrough(fixture, transport, before.cursor);
  const repeated = await eventsThrough(fixture, transport, page.cursor);
  return { created, page, repeated };
}

export async function replayFrame(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  title: string,
) {
  const before = await eventsThrough(fixture, "api");
  const created = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content: { ...skill(), title },
  });
  const response = await eventStream(fixture, before.cursor);
  const reader = response.body?.getReader();
  if (reader === undefined) throw new Error("The event response has no body.");
  try {
    return {
      created,
      media: response.headers.get("content-type"),
      frame: new TextDecoder().decode((await reader.read()).value),
    };
  } finally {
    await reader.cancel();
  }
}

export async function revokedStream(fixture: Awaited<ReturnType<typeof serverFixture>>) {
  const before = await eventsThrough(fixture, "api");
  const response = await eventStream(fixture, before.cursor);
  const reader = response.body?.getReader();
  if (reader === undefined) throw new Error("The event response has no body.");
  await reader.read();
  try {
    return await changedGrants(fixture, "revoked", async () => {
      return readRevokedStream(reader);
    });
  } finally {
    await reader.cancel();
  }
}

export async function hiddenEvents(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  scope: string,
) {
  const before = await eventsThrough(fixture, "api");
  const other =
    scope === "workspace"
      ? await fixture.extraWorkspace("Other workspace")
      : { workspaceId: fixture.identity.workspaceId, identityId: crypto.randomUUID() };
  if (scope !== "workspace")
    await fixture.database.unsafe(FixtureDatabase.membership, [
      other.workspaceId,
      other.identityId,
      AccessRole.editor,
    ]);
  const created = await fixture.catalog.create(other, {
    requestKey: crypto.randomUUID(),
    content: { ...knowledge(), ownerId: other.identityId },
  });
  const page = await eventsThrough(fixture, "api", before.cursor);
  return { created, page };
}

export async function restartedEvents(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  title: string,
) {
  const before = await eventsThrough(fixture, "api");
  const created = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content: { ...skill(), title },
  });
  await fixture.server.stop(true);
  fixture.server = serveLocal(new Catalog(fixture.database), fixture.identity, fixture.telemetry);
  const page = await eventsThrough(fixture, "api", before.cursor);
  return { created, page };
}

async function controlledEventStream(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  after: string,
) {
  const controller = new AbortController();
  const response = await eventStream(fixture, after, controller.signal);
  return { controller, response };
}

async function readRevokedStream(reader: ReadableStreamDefaultReader<Uint8Array>) {
  let output = "";
  for (let attempt = 0; attempt < 4; attempt++) {
    const chunk = await reader.read();
    output += new TextDecoder().decode(chunk.value);
    if (chunk.done) return { output, ended: true };
  }
  return { output, ended: false };
}
