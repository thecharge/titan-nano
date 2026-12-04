import { serverFixture } from "./server.ts";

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
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  }
}
