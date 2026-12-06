import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import {
  StreamableHTTPClientTransport,
  StreamableHTTPError,
} from "@modelcontextprotocol/sdk/client/streamableHttp.js";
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

export async function deniedTool(
  client: Awaited<ReturnType<typeof mcpClient>>,
  name: string,
  args: Record<string, unknown>,
) {
  try {
    return (await client.callTool({ name, arguments: args })).isError === true;
  } catch (error) {
    if (error instanceof StreamableHTTPError && error.code === 403) return true;
    throw error;
  }
}
