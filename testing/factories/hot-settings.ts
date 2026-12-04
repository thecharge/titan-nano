import { TitanClient } from "@titan/sdk";
import { SettingsChangeResultSchema, SettingsUpdateSchema } from "@titan/types";
import { eventStream } from "./events.ts";
import { api, serverFixture } from "./server.ts";
import { settingsCall } from "./settings.ts";

export async function activeStreamSettings(transport: string, rejection?: string) {
  const fixture = await serverFixture();
  const controller = new AbortController();
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
  try {
    const initial = await fixture.catalog.settings.read(fixture.identity);
    const saved = await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: initial.revision,
      requestKey: crypto.randomUUID(),
      values: { ...initial.values, eventPollMs: rejection ? 250 : 10000 },
    });
    const response = await eventStream(fixture, "0", controller.signal);
    reader = response.body?.getReader();
    if (!reader) throw new Error("Missing event stream body");
    const first = new TextDecoder().decode((await reader.read()).value);
    const input = {
      expectedRevision: rejection === "stale" ? initial.revision : saved.revision,
      requestKey: crypto.randomUUID(),
      values: { ...saved.values, eventPollMs: rejection === "invalid" ? 0 : 250 },
    };
    const started = performance.now();
    const change = await changeActiveSettings(fixture, transport, input, rejection);
    const next = new TextDecoder().decode((await reader.read()).value);
    const elapsed = performance.now() - started;
    const current = await fixture.catalog.settings.read(fixture.identity);
    return { first, next, elapsed, change, current, saved };
  } finally {
    controller.abort();
    await reader?.cancel().catch(() => undefined);
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
  }
}

async function changeActiveSettings(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  transport: string,
  input: Parameters<typeof fixture.catalog.settings.update>[1],
  rejection?: string,
) {
  if (rejection) return (await api(fixture.server.url, "settings.update", input)).status;
  if (transport === "sdk")
    return (
      await new TitanClient({ origin: fixture.server.url.origin }).call(
        "settings.update",
        SettingsUpdateSchema.parse(input),
      )
    ).result.revision;
  return SettingsChangeResultSchema.parse(
    await settingsCall(fixture, transport, "settings.update", input),
  ).result.revision;
}
