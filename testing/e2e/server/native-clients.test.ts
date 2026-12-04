import { afterAll, beforeAll, expect, test } from "bun:test";
import { McpToolName, OperationName } from "@titan/constants";
import { skill } from "../../factories/catalog.ts";
import { nativeClientToolJourney } from "../../factories/client-model.ts";
import { stageGuide } from "../../factories/documentation.ts";
import { clientSetupCases, installedClientRegistration } from "../../factories/mcp-clients.ts";
import { changedGrants, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;

beforeAll(async () => {
  fixture = await serverFixture();
  await fixture.catalog.create(fixture.identity, {
    requestKey: "native-client-skill",
    content: { ...skill(), title: "NATIVE_CLIENT_SKILL_FIXTURE" },
  });
});

afterAll(async () => {
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(clientSetupCases)(
  "uses Titan through installed $client with a local model fixture",
  async (input) => {
    const registered = await installedClientRegistration(input.client);
    expect(registered.registered.code).toBe(0);
    const result = await nativeClientToolJourney(input.client, fixture.server.url);
    expect(result.result.code).toBe(0);
    expect(result.methods).toContain("initialize");
    expect(result.methods).toContain("tools/list");
    expect(result.tools).toEqual([McpToolName[OperationName.skillsList]]);
    expect(result.result.stdout).toContain("TITAN_FIXTURE_COMPLETE");
    expect(result.receivedEvidence).toBe(true);
    await stageGuide(`native-client-${input.client}`, [
      `Installed client: ${registered.version.stdout.trim()}.`,
      "The client registered Titan in a temporary profile and discovered its tools over Streamable HTTP.",
      "A deterministic local model fixture selected the skill list tool from the tools seen by that client.",
      "The real Titan server read the skill catalog from PostgreSQL.",
      "The client returned the catalog marker to the model fixture.",
      "This test does not measure live model choices or model quality.",
      "User profiles and provider credentials were not used.",
    ]);
  },
  60000,
);

test.each(clientSetupCases)(
  "keeps revoked catalog records private through installed $client",
  async (input) => {
    const result = await changedGrants(fixture, "revoked", () =>
      nativeClientToolJourney(input.client, fixture.server.url),
    );
    expect(result.tools).toEqual([McpToolName[OperationName.skillsList]]);
    expect(result.receivedEvidence).toBe(false);
  },
  60000,
);
