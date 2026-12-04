import { afterAll, beforeAll, expect, test } from "bun:test";
import { TitanClient } from "@titan/sdk";
import { skill } from "../../factories/catalog.ts";
import { sdkReplay } from "../../factories/sdk.ts";
import { changedGrants, serverFixture } from "../../factories/server.ts";

let fixture: Awaited<ReturnType<typeof serverFixture>>;
beforeAll(async () => {
  fixture = await serverFixture();
});
afterAll(async () => {
  await fixture?.server.stop(true);
  await fixture?.telemetry.shutdown();
  await fixture?.database.close();
});

test.each(["First SDK skill", "Second SDK skill"])(
  "SDK reads committed events: %s",
  async (title) => {
    const replay = await sdkReplay(fixture, title);
    expect(replay.event.entryId).toBe(replay.created.id);
    expect(replay.event.revision).toBe(replay.created.revision);
  },
);

test.each(["reader", "revoked"])("SDK respects changed grants: %s", async (mode) => {
  await changedGrants(fixture, mode, async () => {
    const client = new TitanClient({ origin: fixture.server.url.origin });
    await expect(
      client.call("catalog.create", { requestKey: crypto.randomUUID(), content: skill() }),
    ).rejects.toMatchObject({ code: "ACCESS_DENIED", status: 403 });
  });
});
