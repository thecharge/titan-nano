import { Catalog } from "@titan/catalog";
import { TitanClient, TitanClientError } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { EventResultSchema, ReadEventsSchema } from "@titan/types";
import { FixtureDatabase, skill } from "./catalog.ts";
import { api, serverFixture } from "./server.ts";

export async function sdkContinuityFixture(mode: string) {
  const fixture = await serverFixture();
  const before = await fixture.catalog.events(fixture.identity, {});
  const first = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content: { ...skill(), title: "First continuity event" },
  });
  const second = await fixture.catalog.create(fixture.identity, {
    requestKey: crypto.randomUUID(),
    content: { ...skill(), title: "Second continuity event" },
  });
  const cursors: string[] = [];
  const origins: string[] = [];
  const requested = Promise.withResolvers<void>();
  const proxy = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const input = ReadEventsSchema.parse(await request.json());
      cursors.push(request.headers.get("last-event-id") ?? "missing");
      origins.push(request.headers.get("origin") ?? "missing");
      requested.resolve();
      if (cursors.length === 2) {
        await fixture.server.stop(true);
        fixture.server = serveLocal(
          new Catalog(fixture.database),
          fixture.identity,
          fixture.telemetry,
        );
      }
      if (cursors.length > 1 && mode === "revoked") {
        await fixture.database.unsafe(FixtureDatabase.permissions, [
          fixture.identity.workspaceId,
          fixture.identity.identityId,
          false,
          "owner",
        ]);
        return api(fixture.server.url, "events.read", input);
      }
      if (mode === "exhausted" || mode === "cancel")
        return new Response(": keepalive\n\n", {
          headers: { "content-type": "text/event-stream" },
        });
      if (mode === "malformed")
        return new Response("data: invalid\n\n", {
          headers: { "content-type": "text/event-stream" },
        });
      const response = await api(fixture.server.url, "events.read", {
        after: mode === "replay" ? before.cursor : input.after,
        limit: cursors.length === 1 ? 1 : 100,
      });
      const page = EventResultSchema.parse(await response.json());
      const frame = page.result.events
        .map((event) => `id: ${event.sequence}\ndata: ${JSON.stringify(event)}\n\n`)
        .join("");
      return new Response(
        mode === "wire-crlf" || mode === "wire-cr"
          ? `: stream comment\n${frame}`.replaceAll("\n", mode === "wire-crlf" ? "\r\n" : "\r")
          : frame,
        { headers: { "content-type": "text/event-stream" } },
      );
    },
  });
  return {
    origin: proxy.url.origin,
    after: before.cursor,
    expected: [first.id, second.id],
    cursors,
    origins,
    requested: requested.promise,
    async close() {
      await proxy.stop(true);
      await fixture.server.stop(true);
      await fixture.telemetry.shutdown();
      await fixture.database.close();
    },
  };
}

export async function sdkContinuity(mode: string) {
  const fixture = await sdkContinuityFixture(mode);
  const client = new TitanClient({ origin: fixture.origin, retryDelayMs: 1, timeoutMs: 5000 });
  const stream = client.watchEvents({ after: fixture.after });
  try {
    const first = await stream.next();
    const second = await stream.next();
    return {
      same: [first.value?.entryId, second.value?.entryId].join() === fixture.expected.join(),
      connections: fixture.cursors.length,
      resumed: fixture.cursors[1] === first.value?.sequence,
      sameOrigin: fixture.origins.every((origin) => origin === fixture.origin),
    };
  } finally {
    await stream.return();
    await fixture.close();
  }
}

export async function refusedSdkContinuity(mode: string) {
  const fixture = await sdkContinuityFixture(mode);
  const client = new TitanClient({ origin: fixture.origin, retryDelayMs: 1, timeoutMs: 5000 });
  const stream = client.watchEvents({ after: fixture.after });
  try {
    await stream.next();
    await stream.next();
    return { error: null, connections: fixture.cursors.length };
  } catch (error) {
    return {
      error: error instanceof Error && "code" in error ? error.code : "unknown",
      connections: fixture.cursors.length,
    };
  } finally {
    await stream.return();
    await fixture.close();
  }
}

export async function cancelledSdkContinuity(mode: string) {
  const fixture = await sdkContinuityFixture("cancel");
  const controller = new AbortController();
  const client = new TitanClient({
    origin: fixture.origin,
    retryDelayMs: 1000,
    timeoutMs: mode === "deadline" ? 100 : 5000,
  });
  const stream = client.watchEvents({ after: fixture.after }, controller.signal);
  if (mode === "before") controller.abort();
  const next = stream.next();
  if (mode !== "before") await fixture.requested;
  const timer = setTimeout(() => controller.abort(), mode === "deadline" ? 5000 : 20);
  try {
    await next;
    return { name: null, connections: fixture.cursors.length };
  } catch (error) {
    return {
      name: error instanceof Error ? error.name : "unknown",
      connections: fixture.cursors.length,
    };
  } finally {
    clearTimeout(timer);
    await stream.return();
    await fixture.close();
  }
}

export async function sdkNetworkContinuity(failures: number) {
  const service = await sdkContinuityFixture("close");
  const response = await fetch(service.origin, {
    method: "POST",
    headers: { "content-type": "application/json", "last-event-id": service.after },
    body: JSON.stringify({ after: service.after }),
  });
  const frame = await response.text();
  let requests = 0;
  const listener = Bun.listen({
    hostname: "127.0.0.1",
    port: 0,
    socket: {
      data(socket) {
        requests++;
        if (requests <= failures) socket.end();
        else
          socket.end(
            `HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nContent-Length: ${Buffer.byteLength(frame)}\r\nConnection: close\r\n\r\n${frame}`,
          );
      },
    },
  });
  const stream = new TitanClient({
    origin: `http://127.0.0.1:${listener.port}`,
    retryDelayMs: 1,
    timeoutMs: 5000,
  }).watchEvents({ after: service.after });
  try {
    const event = await stream.next();
    return { requests, event: event.value?.entryId === service.expected[0], error: null };
  } catch (error) {
    return {
      requests,
      event: false,
      error: error instanceof TitanClientError ? error.code : "unknown",
    };
  } finally {
    await stream.return();
    listener.stop(true);
    await service.close();
  }
}
