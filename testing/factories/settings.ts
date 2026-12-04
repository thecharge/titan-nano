import { Catalog } from "@titan/catalog";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { SettingsChangeResultSchema, SettingsReadResultSchema } from "@titan/types";
import { skill } from "./catalog.ts";
import { eventStream } from "./events.ts";
import { api, changedGrants, mcpClient, type serverFixture } from "./server.ts";

export async function settingsCall(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  transport: string,
  operation: string,
  input: unknown = {},
) {
  if (transport === "mcp") {
    const client = await mcpClient(fixture.server.url);
    try {
      return (
        await client.callTool({
          name: operation.replaceAll(".", "_"),
          arguments: input as Record<string, unknown>,
        })
      ).structuredContent;
    } finally {
      await client.close();
    }
  }
  if (transport === "sdk")
    return new TitanClient({ origin: fixture.server.url.origin }).call("settings.read", {});
  return (await api(fixture.server.url, operation, input)).json();
}
export async function saveSettings(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  pageSize: number,
) {
  const state = SettingsReadResultSchema.parse(
    await settingsCall(fixture, "api", "settings.read"),
  ).result;
  const input = {
    expectedRevision: state.revision,
    requestKey: crypto.randomUUID(),
    values: { ...state.values, dashboardPageSize: pageSize },
  };
  const result = SettingsChangeResultSchema.parse(
    await settingsCall(fixture, "api", "settings.update", input),
  );
  return { input, result };
}
export async function settingsDenied(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  role: string,
  operation: string,
  input: unknown = {},
) {
  return changedGrants(fixture, role, async () => ({
    status: (await api(fixture.server.url, operation, input)).status,
    page: (await fetch(new URL("/dashboard?view=settings", fixture.server.url))).status,
  }));
}
export async function settingsRestart(fixture: Awaited<ReturnType<typeof serverFixture>>) {
  const catalog = new Catalog(fixture.database);
  await catalog.initialize();
  const server = serveLocal(catalog, fixture.identity, fixture.telemetry);
  try {
    return SettingsReadResultSchema.parse(await (await api(server.url, "settings.read", {})).json())
      .result;
  } finally {
    await server.stop(true);
  }
}
export async function configuredPage(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  count: number,
) {
  for (let index = 0; index < count + 1; index++)
    await fixture.catalog.create(fixture.identity, {
      requestKey: crypto.randomUUID(),
      content: { ...skill(), title: `Configured page ${index}` },
    });
  await saveSettings(fixture, count);
  const response = await fetch(
    new URL("/dashboard?kind=skill&search=Configured+page", fixture.server.url),
  );
  return { status: response.status, text: await response.text() };
}
export async function settingsStreamLimit(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  maximum: number,
) {
  const state = SettingsReadResultSchema.parse(
    await settingsCall(fixture, "api", "settings.read"),
  ).result;
  await fixture.catalog.settings.update(fixture.identity, {
    expectedRevision: state.revision,
    requestKey: crypto.randomUUID(),
    values: { ...state.values, eventMaxStreams: maximum },
  });
  const server = serveLocal(fixture.catalog, fixture.identity, fixture.telemetry);
  const isolated = { ...fixture, server };
  const streams: Response[] = [];
  try {
    for (let index = 0; index < maximum; index++) streams.push(await eventStream(isolated, "0"));
    const refused = await eventStream(isolated, "0");
    await refused.arrayBuffer();
    return { accepted: streams.map((response) => response.status), refused: refused.status };
  } finally {
    for (const stream of streams) await stream.body?.cancel();
    await server.stop(true);
  }
}
export async function settingsToolHint(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  name: string,
) {
  const client = await mcpClient(fixture.server.url);
  try {
    return (await client.listTools()).tools.find((tool) => tool.name === name)?.annotations
      ?.readOnlyHint;
  } finally {
    await client.close();
  }
}
export async function competingSettings(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  size: number,
) {
  const state = await fixture.catalog.settings.read(fixture.identity);
  const first = api(fixture.server.url, "settings.update", {
    expectedRevision: state.revision,
    requestKey: crypto.randomUUID(),
    values: { ...state.values, dashboardPageSize: size },
  });
  const second = api(fixture.server.url, "settings.update", {
    expectedRevision: state.revision,
    requestKey: crypto.randomUUID(),
    values: { ...state.values, dashboardPageSize: size + 1 },
  });
  const a = await first;
  const b = await second;
  await a.arrayBuffer();
  await b.arrayBuffer();
  return [a.status, b.status].sort();
}
export async function isolatedSettings(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  size: number,
) {
  const identity = { workspaceId: crypto.randomUUID(), identityId: crypto.randomUUID() };
  await fixture.catalog.initializeOwner(identity, "Other settings workspace");
  const previous = await fixture.catalog.settings.read(identity);
  await fixture.catalog.settings.update(identity, {
    expectedRevision: previous.revision,
    requestKey: crypto.randomUUID(),
    values: { ...previous.values, dashboardPageSize: size },
  });
  const current = await fixture.catalog.settings.read(fixture.identity);
  const foreign = await fixture.catalog.settings.history(identity, {});
  return { current, foreign };
}
