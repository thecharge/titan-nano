import { expect, test } from "bun:test";
import { Discovery, PeopleOperations } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { newPerson } from "../../factories/people.ts";
import {
  peoplePrivateCalls,
  peopleTransports,
  personTransportJourney,
  revokedPeopleStream,
  withPeopleServer,
} from "../../factories/people-server.ts";
import { api } from "../../factories/server.ts";

test.each(peopleTransports)("authors reader membership through %s", async (transport) => {
  expect(await personTransportJourney(transport, "reader")).toEqual({
    revision: 1,
    role: "reader",
    history: 1,
    people: 2,
    me: true,
  });
});

test.each(peopleTransports)("authors editor membership through %s", async (transport) => {
  expect(await personTransportJourney(transport, "editor")).toEqual({
    revision: 1,
    role: "editor",
    history: 1,
    people: 2,
    me: true,
  });
});

test.each(peoplePrivateCalls)("denies a reader before parsing $operation", async (entry) => {
  await withPeopleServer(async (catalog, owner, _base, asMember) => {
    const person = await catalog.people.update(owner, newPerson());
    const server = asMember({ workspaceId: owner.workspaceId, identityId: person.identityId });
    expect((await api(server.url, entry.operation, entry.input)).status).toBe(403);
    expect((await api(server.url, "people.me", {})).status).toBe(200);
  });
});

test.each(["reader", "editor"])("rechecks a changed %s on its open member stream", async (role) => {
  const result = await revokedPeopleStream(role);
  expect(result.first).toMatchObject({ action: "people.update" });
  expect(result.role).toBe(role);
  expect(result.next).toMatchObject({ code: "UNAVAILABLE" });
  expect(result.ownerStatus).toBe(200);
  expect(result.memberStatus).toBe(403);
});

test.each([true, false])(
  "applies the member stream switch without a restart: %s",
  async (enabled) => {
    await withPeopleServer(async (catalog, owner, base) => {
      const settings = await catalog.settings.read(owner);
      await catalog.settings.update(owner, {
        expectedRevision: settings.revision,
        requestKey: crypto.randomUUID(),
        values: { ...settings.values, eventsEnabled: enabled },
      });
      const client = new TitanClient({ origin: base.origin });
      const discovery = await client.call("capabilities.list", { limit: Discovery.maximum });
      const streams = discovery.result.capabilities.filter((entry) => entry.streams);
      expect(streams.map((entry) => entry.operation).sort()).toEqual([
        "events.read",
        "people.events",
        "projects.events",
        "runs.events",
      ]);
      expect(streams.every((entry) => entry.available === enabled)).toBe(true);
      expect((await api(base, PeopleOperations.events, { topic: "people" })).status).toBe(
        enabled ? 200 : 503,
      );
    });
  },
);
