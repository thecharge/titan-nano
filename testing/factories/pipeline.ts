import { changedGrants, serverFixture } from "./server.ts";

export const pipelineAccessCases = [
  { role: "owner", operation: "catalog.create", input: {}, status: 400 },
  { role: "owner", operation: "catalog.get", input: { id: "bad" }, status: 400 },
  { role: "reader", operation: "catalog.create", input: {}, status: 403 },
  { role: "reader", operation: "settings.update", input: {}, status: 403 },
  { role: "revoked", operation: "catalog.get", input: { id: "bad" }, status: 403 },
  { role: "revoked", operation: "events.read", input: { after: "bad" }, status: 403 },
];

export async function pipelineAccess(
  role: string,
  operation: string,
  input: unknown,
  stream = false,
) {
  const fixture = await serverFixture();
  try {
    if (role === "disabled") {
      const settings = await fixture.catalog.settings.read(fixture.identity);
      await fixture.catalog.settings.update(fixture.identity, {
        expectedRevision: settings.revision,
        requestKey: crypto.randomUUID(),
        values: { ...settings.values, eventsEnabled: false },
      });
      return await pipelineResponse(fixture.server.url, operation, input, stream);
    }
    if (role === "owner")
      return await pipelineResponse(fixture.server.url, operation, input, stream);
    return await changedGrants(fixture, role, async () =>
      pipelineResponse(fixture.server.url, operation, input, stream),
    );
  } finally {
    await fixture.close();
  }
}

async function pipelineResponse(base: URL, operation: string, input: unknown, stream: boolean) {
  const response = await fetch(new URL(`/api/v1/${operation}`, base), {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: stream ? "text/event-stream" : "application/json",
    },
    body: JSON.stringify(input),
  });
  await response.arrayBuffer();
  return response.status;
}

export const pipelineStreamCases = [
  { role: "disabled", operation: "events.read", input: { after: "bad" }, status: 503 },
  { role: "disabled", operation: "runs.events", input: { id: "bad" }, status: 503 },
  { role: "owner", operation: "events.read", input: { after: "bad" }, status: 400 },
  { role: "owner", operation: "runs.events", input: { id: "bad" }, status: 400 },
  { role: "revoked", operation: "events.read", input: { after: "bad" }, status: 403 },
  { role: "revoked", operation: "runs.events", input: { id: "bad" }, status: 403 },
];

export const pipelineDiscoveryCases = [
  { role: "owner", query: "?limit=1", status: 200 },
  { role: "reader", query: "?offset=0&limit=2", status: 200 },
  { role: "owner", query: "?limit=invalid", status: 400 },
  { role: "owner", query: "?offset=-1", status: 400 },
  { role: "revoked", query: "?limit=invalid", status: 403 },
  { role: "revoked", query: "?offset=-1", status: 403 },
  { role: "revoked", query: "?limit=1", status: 403 },
];

async function discoveryResponse(base: URL, query: string): Promise<number> {
  const response = await fetch(new URL(`/capabilities${query}`, base));
  await response.arrayBuffer();
  return response.status;
}

export async function pipelineDiscoveryAccess(role: string, query: string) {
  const fixture = await serverFixture();
  try {
    if (role === "owner") return await discoveryResponse(fixture.server.url, query);
    return await changedGrants(fixture, role, async () =>
      discoveryResponse(fixture.server.url, query),
    );
  } finally {
    await fixture.close();
  }
}

export async function pipelineDiscoveryQuota(query: string) {
  const fixture = await serverFixture();
  try {
    const settings = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: settings.revision,
      requestKey: crypto.randomUUID(),
      values: { ...settings.values, requestLimit: 1, requestWindowMs: 60000 },
    });
    const first = await discoveryResponse(fixture.server.url, query);
    const second = await discoveryResponse(fixture.server.url, "?limit=1");
    return { first, second };
  } finally {
    await fixture.close();
  }
}
