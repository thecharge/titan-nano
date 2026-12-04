import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { ServerSettings } from "@titan/constants";

export async function mcpClient(base: URL, name = "titan-e2e") {
  const client = new Client({ name, version: "0.2.0-alpha.1" });
  const transport = new StreamableHTTPClientTransport(new URL("/mcp", base));
  await client.connect(transport);
  return client;
}

export async function api(base: URL, name: string, input: unknown, origin?: string) {
  const headers = {
    "content-type": "application/json",
    ...(origin === undefined ? {} : { origin }),
  };
  return fetch(new URL(ServerSettings.apiPrefix + name, base), {
    method: "POST",
    headers,
    body: JSON.stringify(input),
  });
}
