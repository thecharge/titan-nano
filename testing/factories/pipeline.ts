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
    if (role === "owner")
      return await pipelineResponse(fixture.server.url, operation, input, stream);
    return await changedGrants(fixture, role, async () =>
      pipelineResponse(fixture.server.url, operation, input, stream),
    );
  } finally {
    await fixture.server.stop(true);
    await fixture.telemetry.shutdown();
    await fixture.database.close();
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
  { role: "owner", operation: "events.read", input: { after: "bad" }, status: 400 },
  { role: "owner", operation: "runs.events", input: { id: "bad" }, status: 400 },
  { role: "revoked", operation: "events.read", input: { after: "bad" }, status: 403 },
  { role: "revoked", operation: "runs.events", input: { id: "bad" }, status: 403 },
];
