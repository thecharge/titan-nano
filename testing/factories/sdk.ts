import { ErrorCode, ServerSettings } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { skill } from "./catalog.ts";
import type { serverFixture } from "./server.ts";

export async function sdkReplay(fixture: Awaited<ReturnType<typeof serverFixture>>, title: string) {
  const client = new TitanClient({ origin: fixture.server.url.origin, timeoutMs: 5000 });
  const before = await client.call("events.read", {});
  const created = await client.call("catalog.create", {
    requestKey: crypto.randomUUID(),
    content: { ...skill(), title },
  });
  const stream = client.events({ after: before.result.cursor });
  try {
    const event = await stream.next();
    if (event.done) throw new Error("The SDK stream ended before the committed event.");
    return { created: created.result, event: event.value };
  } finally {
    await stream.return();
  }
}

export async function sdkStreamFrame(frame: string, chunkBytes = 0) {
  const bytes = new TextEncoder().encode(frame);
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    fetch() {
      let offset = 0;
      return new Response(
        new ReadableStream<Uint8Array>({
          async pull(controller) {
            if (offset >= bytes.length) return controller.close();
            const end = Math.min(bytes.length, offset + (chunkBytes || bytes.length));
            controller.enqueue(bytes.subarray(offset, end));
            offset = end;
            await Bun.sleep(1);
          },
        }),
        { headers: { "content-type": "text/event-stream" } },
      );
    },
  });
  const stream = new TitanClient({ origin: server.url.origin }).events();
  try {
    return await stream.next();
  } finally {
    await stream.return();
    await server.stop(true);
  }
}

export async function sdkResponse(status: number, body: unknown) {
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    fetch: () => Response.json(body, { status }),
  });
  try {
    const client = new TitanClient({ origin: server.url.origin });
    return await client.call("catalog.list", {});
  } finally {
    await server.stop(true);
  }
}

export async function sdkMalformed(body: string) {
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    fetch: () => new Response(body),
  });
  try {
    return await new TitanClient({ origin: server.url.origin }).call("catalog.list", {});
  } finally {
    await server.stop(true);
  }
}

export async function sdkStreamMedia(media: string) {
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    fetch: () => new Response("not an event stream", { headers: { "content-type": media } }),
  });
  const stream = new TitanClient({ origin: server.url.origin }).events();
  try {
    return await stream.next();
  } finally {
    await stream.return();
    await server.stop(true);
  }
}

export async function sdkRequest(originSuffix: string) {
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    async fetch(request) {
      const input: unknown = await request.json();
      if (
        new URL(request.url).pathname !== "/api/v1/catalog.list" ||
        JSON.stringify(input) !==
          JSON.stringify({
            projectId: null,
            scope: null,
            kind: null,
            after: null,
            search: null,
            limit: 100,
          })
      )
        return Response.json({ error: ErrorCode.invalid }, { status: 400 });
      return Response.json({ result: [] });
    },
  });
  try {
    return await new TitanClient({ origin: server.url.origin + originSuffix }).call(
      "catalog.list",
      {},
    );
  } finally {
    await server.stop(true);
  }
}

export async function sdkDeadline(stream: boolean, stalled: boolean) {
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    fetch() {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(stream ? ": keepalive\n\n" : stalled ? "{" : '{"result":[]}'),
          );
          if (!stalled) controller.close();
        },
      });
      return new Response(body, {
        headers: { "content-type": stream ? "text/event-stream" : "application/json" },
      });
    },
  });
  const client = new TitanClient({ origin: server.url.origin, timeoutMs: stalled ? 100 : 5000 });
  const events = client.events();
  try {
    return stream ? await events.next() : await client.call("catalog.list", {});
  } finally {
    await events.return();
    await server.stop(true);
  }
}
