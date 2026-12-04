import { TitanClient, TitanClientError } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { skill } from "./catalog.ts";
import { api, changedGrants, mcpClient, serverFixture } from "./server.ts";
import { settingsCall } from "./settings.ts";

export const admissionTransports = ["api", "mcp", "sdk"];

export async function configureAdmission(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  requestLimit: number,
  requestWindowMs = 60000,
) {
  const state = await fixture.catalog.settings.read(fixture.identity);
  return fixture.catalog.settings.update(fixture.identity, {
    expectedRevision: state.revision,
    requestKey: crypto.randomUUID(),
    values: { ...state.values, requestLimit, requestWindowMs },
  });
}

async function admissionCall(base: URL, transport: string) {
  if (transport === "mcp") {
    const client = await mcpClient(base);
    try {
      const result = await client.callTool({ name: "catalog_list", arguments: {} });
      return result.isError ? "REQUEST_LIMIT" : "ok";
    } finally {
      await client.close();
    }
  }
  if (transport === "sdk") {
    try {
      await new TitanClient({ origin: base.origin, maxAttempts: 1 }).call("catalog.list", {});
      return "ok";
    } catch (error) {
      if (error instanceof TitanClientError) return error.code;
      throw error;
    }
  }
  const response = await api(base, "catalog.list", {});
  const body = await response.json();
  return response.ok ? "ok" : body.error;
}

export async function admissionJourney(transport: string) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, 2);
    const calls: string[] = [];
    for (let count = 0; count < 3; count++)
      calls.push(await admissionCall(fixture.server.url, transport));
    const refused = await api(fixture.server.url, "catalog.list", {});
    await refused.arrayBuffer();
    return { calls, status: refused.status, retry: refused.headers.get("retry-after") };
  } finally {
    await closeAdmission(fixture);
  }
}

export async function closeAdmission(fixture: Awaited<ReturnType<typeof serverFixture>>) {
  await fixture.server.stop(true);
  await fixture.telemetry.shutdown();
  await fixture.database.close();
}

export async function competingAdmission(limit: number) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, limit);
    for (let count = 1; count < limit; count++) await api(fixture.server.url, "catalog.list", {});
    const first = api(fixture.server.url, "catalog.list", {});
    const second = api(fixture.server.url, "catalog.list", {});
    const a = await first;
    const b = await second;
    await a.arrayBuffer();
    await b.arrayBuffer();
    return [a.status, b.status].sort();
  } finally {
    await closeAdmission(fixture);
  }
}

export async function retainedAdmission(transport: string) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, 1);
    await admissionCall(fixture.server.url, "api");
    const replacement = serveLocal(fixture.catalog, fixture.identity, fixture.telemetry);
    try {
      return await admissionCall(replacement.url, transport);
    } finally {
      await replacement.stop(true);
    }
  } finally {
    await closeAdmission(fixture);
  }
}

export async function deniedAdmission(role: string) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, 1);
    await admissionCall(fixture.server.url, "api");
    return await changedGrants(fixture, role, async () => {
      const response = await api(fixture.server.url, "catalog.create", {});
      await response.arrayBuffer();
      return response.status;
    });
  } finally {
    await closeAdmission(fixture);
  }
}

export async function changedAdmission(mode: string) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, 1, 1000);
    await admissionCall(fixture.server.url, "api");
    const refused = await admissionCall(fixture.server.url, "api");
    if (mode === "limit") await configureAdmission(fixture, 2, 1000);
    else await Bun.sleep(1100);
    return { refused, next: await admissionCall(fixture.server.url, "mcp") };
  } finally {
    await closeAdmission(fixture);
  }
}

export async function isolatedAdmission(mode: string) {
  const fixture = await serverFixture();
  const identity = {
    workspaceId: mode === "person" ? fixture.identity.workspaceId : crypto.randomUUID(),
    identityId: crypto.randomUUID(),
  };
  try {
    await configureAdmission(fixture, 1);
    await admissionCall(fixture.server.url, "api");
    if (mode === "person")
      await fixture.database.unsafe(
        "INSERT INTO titan_membership(workspace_id,identity_id,role) VALUES ($1,$2,'reader')",
        [identity.workspaceId, identity.identityId],
      );
    else await fixture.catalog.initializeOwner(identity, "Isolated request window");
    const other = serveLocal(fixture.catalog, identity, fixture.telemetry);
    try {
      return {
        own: await admissionCall(fixture.server.url, "api"),
        other: await admissionCall(other.url, "api"),
        rows: await fixture.database.unsafe(
          "SELECT used FROM titan_request_window WHERE workspace_id=$1 AND identity_id=$2",
          [fixture.identity.workspaceId, fixture.identity.identityId],
        ),
      };
    } finally {
      await other.stop(true);
    }
  } finally {
    await closeAdmission(fixture);
  }
}

export async function exhaustedAdmission(operation: string) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, 1);
    await admissionCall(fixture.server.url, "api");
    const response = await fetch(new URL(`/api/v1/${operation}`, fixture.server.url), {
      method: "POST",
      headers: { "content-type": "application/json", accept: "text/event-stream" },
      body: "{}",
    });
    await response.arrayBuffer();
    const health = await api(fixture.server.url, "about", {});
    await health.arrayBuffer();
    return { refused: response.status, health: health.status };
  } finally {
    await closeAdmission(fixture);
  }
}

export async function mixedAdmission(transport: string) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, 2);
    const first = await admissionCall(fixture.server.url, "api");
    const second = await admissionCall(fixture.server.url, transport);
    const last = await admissionCall(fixture.server.url, transport === "mcp" ? "sdk" : "mcp");
    return [first, second, last];
  } finally {
    await closeAdmission(fixture);
  }
}

export async function legacyAdmissionSettings(transport: string) {
  const fixture = await serverFixture();
  try {
    const saved = await configureAdmission(fixture, 7, 5000);
    await settingsCall(fixture, transport, "settings.update", {
      expectedRevision: saved.revision,
      requestKey: crypto.randomUUID(),
      values: { dashboardPageSize: 9, eventPollMs: 1000, eventMaxStreams: 32 },
    });
    const current = await fixture.catalog.settings.read(fixture.identity);
    return { limit: current.values.requestLimit, window: current.values.requestWindowMs };
  } finally {
    await closeAdmission(fixture);
  }
}

export async function refusedAdmissionWrite(title: string) {
  const fixture = await serverFixture();
  try {
    await configureAdmission(fixture, 1);
    await admissionCall(fixture.server.url, "api");
    const input = { requestKey: crypto.randomUUID(), content: { ...skill(), title } };
    const refused = await api(fixture.server.url, "catalog.create", input);
    await refused.arrayBuffer();
    const before = await fixture.catalog.list(fixture.identity, {});
    await configureAdmission(fixture, 3);
    const created = await (await api(fixture.server.url, "catalog.create", input)).json();
    const replay = await (await api(fixture.server.url, "catalog.create", input)).json();
    return { status: refused.status, before: before.length, created, replay };
  } finally {
    await closeAdmission(fixture);
  }
}
