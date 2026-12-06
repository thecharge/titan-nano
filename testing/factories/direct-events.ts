import { spyOn } from "bun:test";
import * as timers from "node:timers/promises";
import { serverFixture } from "./server.ts";

export async function stoppedEventWait(mode: string) {
  const fixture = await serverFixture();
  const controller = new AbortController();
  const original = timers.setTimeout;
  let stopped = 0;
  let response: Response | undefined;
  const probe = spyOn(timers, "setTimeout").mockImplementation(async (duration, value, options) => {
    const result = await original(duration, value, options);
    if (stopped++ === 0) {
      if (mode === "abort") controller.abort();
      else await response?.body?.cancel();
    }
    return result;
  });
  try {
    const settings = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      requestKey: crypto.randomUUID(),
      expectedRevision: settings.revision,
      values: { ...settings.values, eventMaxStreams: 1, eventPollMs: 250 },
    });
    const request = (signal: AbortSignal | null = null) =>
      new Request(new URL("/api/events.read", fixture.server.url), {
        method: "POST",
        headers: { "content-type": "application/json", accept: "text/event-stream" },
        body: JSON.stringify({ after: "999999999" }),
        signal,
      });
    response = await fixture.server.fetch(request(controller.signal));
    const first = response.status;
    const deadline = Date.now() + 2000;
    while (stopped === 0 && Date.now() < deadline) await Bun.sleep(10);
    const replacement = await fixture.server.fetch(request());
    const second = replacement.status;
    await replacement.body?.cancel();
    return { first, second, stopped };
  } finally {
    probe.mockRestore();
    controller.abort();
    await response?.body?.cancel().catch(() => undefined);
    await fixture.close();
  }
}

export async function directlyCancelledEvents(mode: string) {
  const fixture = await serverFixture();
  const controller = new AbortController();
  let response: Response | undefined;
  try {
    const settings = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      requestKey: crypto.randomUUID(),
      expectedRevision: settings.revision,
      values: { ...settings.values, eventMaxStreams: 1 },
    });
    const request = () =>
      new Request(new URL("/api/events.read", fixture.server.url), {
        method: "POST",
        headers: { "content-type": "application/json", accept: "text/event-stream" },
        body: "{}",
        signal: controller.signal,
      });
    response = await fixture.server.fetch(request());
    const initial = response.status;
    if (mode === "abort") controller.abort();
    await response.body?.cancel();
    const replacement = await fixture.server.fetch(
      new Request(new URL("/api/events.read", fixture.server.url), {
        method: "POST",
        headers: { "content-type": "application/json", accept: "text/event-stream" },
        body: "{}",
      }),
    );
    const status = replacement.status;
    await replacement.body?.cancel();
    return { initial, status };
  } finally {
    controller.abort();
    await response?.body?.cancel().catch(() => undefined);
    await fixture.close();
  }
}
