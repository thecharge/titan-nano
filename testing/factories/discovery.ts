import { CallToolResultSchema } from "@modelcontextprotocol/sdk/types.js";
import { Discovery } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { type CapabilityDiscovery, DiscoveryResultSchema } from "@titan/types";
import { api, mcpClient, type serverFixture } from "./server.ts";

export async function discoveryResult(base: URL, transport: string) {
  if (transport === "sdk")
    return new TitanClient({ origin: base.origin }).call("capabilities.list", {
      limit: Discovery.maximum,
    });
  if (transport === "get")
    return DiscoveryResultSchema.parse(
      await (await fetch(new URL(`/capabilities?limit=${Discovery.maximum}`, base))).json(),
    );
  if (transport === "api")
    return DiscoveryResultSchema.parse(
      await (await api(base, "capabilities.list", { limit: Discovery.maximum })).json(),
    );
  const client = await mcpClient(base);
  try {
    const result = CallToolResultSchema.parse(
      await client.callTool({ name: "capabilities_list", arguments: { limit: Discovery.maximum } }),
    );
    return DiscoveryResultSchema.parse(result.structuredContent);
  } finally {
    await client.close();
  }
}

export async function discoveryToggle(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  enabled: boolean,
) {
  const before = await fixture.catalog.settings.read(fixture.identity);
  try {
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: before.revision,
      requestKey: crypto.randomUUID(),
      values: { ...before.values, skillDiscoveryEnabled: enabled },
    });
    return await discoveryResult(fixture.server.url, "sdk");
  } finally {
    const current = await fixture.catalog.settings.read(fixture.identity);
    await fixture.catalog.settings.update(fixture.identity, {
      expectedRevision: current.revision,
      requestKey: crypto.randomUUID(),
      values: before.values,
    });
  }
}

export async function discoveryContracts(base: URL, result: CapabilityDiscovery) {
  const client = await mcpClient(base);
  try {
    const tools = (await client.listTools()).tools.map((entry) => entry.name).sort();
    const contracts = await (await fetch(result.openapiUrl)).json();
    return {
      tools,
      matching: result.capabilities.every(
        (entry) =>
          contracts.paths[new URL(entry.apiUrl).pathname].post["x-titan-mcp-tool"] === entry.tool,
      ),
      discoveryId: contracts.paths["/capabilities"].get.operationId,
      parameters: contracts.paths["/capabilities"].get.parameters,
    };
  } finally {
    await client.close();
  }
}
