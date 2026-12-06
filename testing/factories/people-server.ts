import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import type { Catalog } from "@titan/catalog";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { Telemetry } from "@titan/telemetry";
import {
  type Database,
  type Identity,
  type OperationInput,
  type OperationKey,
  OperationSchemas,
  PersonUpdateSchema,
} from "@titan/types";
import { newPerson, withPeople } from "./people.ts";
import { api, mcpClient } from "./server.ts";

export const peopleTransports = ["api", "mcp", "sdk"];
export const peoplePrivateCalls = [
  { operation: "people.read", input: { identityId: "invalid" } },
  { operation: "people.list", input: { limit: -1 } },
  { operation: "people.update", input: {} },
  { operation: "people.history", input: {} },
  { operation: "people.events", input: { topic: "people", after: "invalid" } },
];

export async function withPeopleServer<T>(
  work: (
    catalog: Catalog,
    owner: Identity,
    base: URL,
    asMember: (identity: Identity) => ReturnType<typeof serveLocal>,
    database: Database,
  ) => Promise<T>,
): Promise<T> {
  return withPeople(async (catalog, owner, database) => {
    const telemetry = new Telemetry(database);
    const server = serveLocal(catalog, owner, telemetry);
    const members: ReturnType<typeof serveLocal>[] = [];
    try {
      return await work(
        catalog,
        owner,
        server.url,
        (identity) => {
          const member = serveLocal(catalog, identity, telemetry);
          members.push(member);
          return member;
        },
        database,
      );
    } finally {
      for (const member of members) await member.stop(true);
      await server.stop(true);
      await telemetry.shutdown();
    }
  });
}

async function personCall<K extends OperationKey>(
  base: URL,
  transport: string,
  operation: K,
  input: OperationInput<K>,
) {
  if (transport === "sdk") return new TitanClient({ origin: base.origin }).call(operation, input);
  if (transport === "api") {
    const response = await api(base, operation, input);
    if (!response.ok) throw new Error(String(response.status));
    return OperationSchemas[operation].output.parse(await response.json());
  }
  const client = await mcpClient(base);
  try {
    const response = CallToolResultSchema.parse(
      await client.callTool({ name: OperationSchemas[operation].toolName, arguments: input }),
    );
    if (response.isError) throw new Error("MCP call refused");
    return OperationSchemas[operation].output.parse(response.structuredContent);
  } finally {
    await client.close();
  }
}

export async function personTransportJourney(transport: string, role: string) {
  return withPeopleServer(async (_catalog, owner, base) => {
    const client = new TitanClient({ origin: base.origin });
    const input = PersonUpdateSchema.parse(newPerson(role));
    await personCall(base, transport, "people.update", input);
    await personCall(base, transport, "people.update", input);
    const read = await client.call("people.read", { identityId: input.identityId });
    const history = await client.call("people.history", { identityId: input.identityId });
    const listed = await client.call("people.list", {});
    const me = await client.call("people.me", {});
    return {
      revision: read.result.revision,
      role: read.result.role,
      history: history.result.length,
      people: listed.result.length,
      me: me.result.identityId === owner.identityId,
    };
  });
}

export async function revokedPeopleStream(role: string) {
  return withPeopleServer(async (catalog, owner, base, asMember) => {
    const person = await catalog.people.update(owner, newPerson("owner"));
    const server = asMember({ workspaceId: owner.workspaceId, identityId: person.identityId });
    const stream = new TitanClient({ origin: server.url.origin }).events({ topic: "people" });
    try {
      const first = await stream.next();
      const changed = await catalog.people.update(owner, {
        ...newPerson(role, person.identityId),
        expectedRevision: person.revision,
      });
      const next = await stream.next().then(
        () => "unexpected",
        (error: unknown) => error,
      );
      return {
        first: first.value,
        role: changed.role,
        next,
        ownerStatus: (await api(base, "people.events", { topic: "people" })).status,
        memberStatus: (await api(server.url, "people.events", { topic: "people" })).status,
      };
    } finally {
      await stream.return();
    }
  });
}
