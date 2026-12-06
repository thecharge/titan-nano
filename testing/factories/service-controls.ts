import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { ApiContract, ErrorCode, FeatureOperations, ServerSettings } from "@titan/constants";
import { TitanClient, TitanClientError } from "@titan/sdk";
import type { FeatureKey } from "@titan/types";
import { skill } from "./catalog.ts";
import { eventStream } from "./events.ts";
import { mcpClient, type serverFixture } from "./server.ts";

export const featureCases = FeatureOperations.flatMap((rule) =>
  ["api", "mcp", "sdk"].map((transport) => ({ key: rule.key, transport })),
);

export async function featureJourney(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  key: FeatureKey,
  transport: string,
) {
  const before = await fixture.catalog.settings.read(fixture.identity);
  try {
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: before.revision,
      requestKey: crypto.randomUUID(),
      values: { ...before.values, [key]: false },
    });
    const disabled = await featureAttempt(fixture, key, transport);
    const current = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: current.revision,
      requestKey: crypto.randomUUID(),
      values: {
        dashboardPageSize: current.values.dashboardPageSize,
        eventPollMs: current.values.eventPollMs,
        eventMaxStreams: current.values.eventMaxStreams,
      },
    });
    const legacy = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: legacy.revision,
      requestKey: crypto.randomUUID(),
      values: { ...legacy.values, [key]: true },
    });
    const enabled = await featureAttempt(fixture, key, transport);
    return { disabled, enabled, preserved: legacy.values[key] === false };
  } finally {
    const state = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: state.revision,
      requestKey: crypto.randomUUID(),
      values: before.values,
    });
  }
}

async function featureAttempt(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  key: FeatureKey,
  transport: string,
) {
  const operation =
    key === "catalogWritesEnabled"
      ? "catalog.create"
      : key === "skillDiscoveryEnabled"
        ? "skills.list"
        : "events.read";
  const input =
    operation === "catalog.create" ? { requestKey: crypto.randomUUID(), content: skill() } : {};
  if (transport === "mcp") {
    const client = await mcpClient(fixture.server.url);
    try {
      const result = CallToolResultSchema.parse(
        await client.callTool({
          name: operation.replaceAll(".", "_"),
          arguments: input,
        }),
      );
      const block = result.content.find((entry) => entry.type === "text");
      return result.isError && block?.type === "text" ? JSON.parse(block.text).error : "ok";
    } finally {
      await client.close();
    }
  }
  if (transport === "sdk") {
    const client = new TitanClient({ origin: fixture.server.url.origin, maxAttempts: 1 });
    try {
      await (operation === "catalog.create"
        ? client.call(operation, { requestKey: crypto.randomUUID(), content: skill() })
        : client.call(operation, {}));
      return "ok";
    } catch (error) {
      return error instanceof TitanClientError ? error.code : "unknown";
    }
  }
  const response = await fetch(new URL(ApiContract.prefix + operation, fixture.server.url), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await response.json();
  return response.ok ? "ok" : body.error;
}

export async function versionRequest(base: URL, path: string, version?: string) {
  const response = await fetch(new URL(path, base), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...(version === undefined ? {} : { [ApiContract.header]: version }),
    },
    body: "{}",
  });
  return {
    status: response.status,
    version: response.headers.get(ApiContract.header),
    body: await response.json(),
  };
}

export const retryCases = [
  {
    status: 503,
    failures: 5,
    attempts: 3,
    expected: 1,
    success: false,
    retryAfter: "9".repeat(400),
  },
  { status: 503, failures: 1, attempts: 3, expected: 2, success: true, retryAfter: "0" },
  { status: 429, failures: 2, attempts: 3, expected: 3, success: true, retryAfter: "invalid" },
  { status: 403, failures: 5, attempts: 3, expected: 1, success: false, retryAfter: "0" },
  { status: 503, failures: 5, attempts: 2, expected: 2, success: false, retryAfter: "0" },
  { status: 503, failures: 5, attempts: 1, expected: 1, success: false, retryAfter: "0" },
  { status: 503, failures: 5, attempts: 3, expected: 1, success: false, retryAfter: "3600" },
];

export async function retryJourney(
  status: number,
  failures: number,
  attempts: number,
  retryAfter: string,
) {
  let requests = 0;
  const bodies: string[] = [];
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    async fetch(request) {
      requests++;
      bodies.push(await request.text());
      return requests <= failures
        ? Response.json(
            { error: ErrorCode.unavailable },
            { status, headers: { "retry-after": retryAfter } },
          )
        : Response.json({ result: [] });
    },
  });
  try {
    const client = new TitanClient({
      origin: server.url.origin,
      maxAttempts: attempts,
      retryDelayMs: 1,
    });
    try {
      await client.call("catalog.list", {});
      return { requests, bodies, success: true };
    } catch {
      return { requests, bodies, success: false };
    }
  } finally {
    await server.stop(true);
  }
}

export async function committedRetry(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  lost: number,
) {
  let requests = 0;
  const bodies: string[] = [];
  const proxy = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    async fetch(request) {
      requests++;
      const body = await request.text();
      bodies.push(body);
      const response = await fetch(new URL(new URL(request.url).pathname, fixture.server.url), {
        method: "POST",
        headers: { "content-type": "application/json", origin: fixture.server.url.origin },
        body,
      });
      const bytes = await response.arrayBuffer();
      return requests <= lost
        ? Response.json(
            { error: ErrorCode.unavailable },
            { status: 503, headers: { "retry-after": "0" } },
          )
        : new Response(bytes, { status: response.status, headers: response.headers });
    },
  });
  try {
    const title = `Retry ${crypto.randomUUID()}`;
    const result = await new TitanClient({ origin: proxy.url.origin, retryDelayMs: 1 }).call(
      "catalog.create",
      {
        requestKey: crypto.randomUUID(),
        content: { ...skill(), title },
      },
    );
    const records = await fixture.catalog.list(fixture.identity, { search: title });
    return { result, requests, bodies, records: records.length };
  } finally {
    await proxy.stop(true);
  }
}

export async function cancelledRetry(deadline: boolean) {
  let requests = 0;
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    fetch() {
      requests++;
      return Response.json(
        { error: ErrorCode.unavailable },
        { status: 503, headers: { "retry-after": "1" } },
      );
    },
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), deadline ? 500 : 20);
  try {
    const client = new TitanClient({ origin: server.url.origin, timeoutMs: deadline ? 20 : 1000 });
    try {
      await client.call("catalog.list", {}, controller.signal);
      return { requests, aborted: false };
    } catch (error) {
      return { requests, aborted: error instanceof DOMException && error.name === "AbortError" };
    }
  } finally {
    clearTimeout(timer);
    await server.stop(true);
  }
}

export async function mismatchedVersion(stream: boolean) {
  let requests = 0;
  const server = Bun.serve({
    hostname: ServerSettings.host,
    port: 0,
    fetch() {
      requests++;
      return new Response(stream ? "event: heartbeat\ndata: {}\n\n" : '{"result":[]}', {
        headers: {
          [ApiContract.header]: "99",
          "content-type": stream ? "text/event-stream" : "application/json",
        },
      });
    },
  });
  try {
    const client = new TitanClient({ origin: server.url.origin });
    return await mismatchAttempt(client, stream, () => requests);
  } finally {
    await server.stop(true);
  }
}

export async function disabledEventStream(fixture: Awaited<ReturnType<typeof serverFixture>>) {
  const before = await fixture.catalog.settings.read(fixture.identity);
  const page = await fixture.catalog.events(fixture.identity, {});
  const response = await eventStream(fixture, page.cursor);
  const reader = response.body?.getReader();
  if (reader === undefined) throw new Error("The event response has no body.");
  try {
    await reader.read();
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: before.revision,
      requestKey: crypto.randomUUID(),
      values: { ...before.values, eventsEnabled: false },
    });
    return await endedEventStream(reader);
  } finally {
    await reader.cancel();
    const state = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: state.revision,
      requestKey: crypto.randomUUID(),
      values: before.values,
    });
  }
}

async function endedEventStream(reader: ReadableStreamDefaultReader<Uint8Array>) {
  let output = "";
  for (let attempt = 0; attempt < 4; attempt++) {
    const chunk = await reader.read();
    output += new TextDecoder().decode(chunk.value);
    if (chunk.done) return { output, ended: true };
  }
  return { output, ended: false };
}

export async function networkRetry(failures: number) {
  let requests = 0;
  const listener = Bun.listen({
    hostname: ServerSettings.host,
    port: 0,
    socket: {
      data(socket) {
        requests++;
        if (requests <= failures) socket.end();
        else
          socket.end(
            'HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: 13\r\nConnection: close\r\n\r\n{"result":[]}',
          );
      },
    },
  });
  try {
    const client = new TitanClient({
      origin: `http://127.0.0.1:${listener.port}`,
      retryDelayMs: 1,
    });
    try {
      const result = await client.call("catalog.list", {});
      return { requests, result, failed: false };
    } catch (error) {
      return { requests, failed: true, error: String(error) };
    }
  } finally {
    listener.stop(true);
  }
}

async function mismatchAttempt(client: TitanClient, stream: boolean, count: () => number) {
  try {
    if (stream) await client.events().next();
    else await client.call("catalog.list", {});
    return { requests: count(), error: "none" };
  } catch (error) {
    return { requests: count(), error: error instanceof TitanClientError ? error.code : "unknown" };
  }
}
