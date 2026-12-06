import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { TitanClient } from "@titan/sdk";
import { type OperationKey, OperationSchemas } from "@titan/types";

export async function operationClient(
  base: URL,
  transport: string,
  contextId: string,
  operation: OperationKey,
  input: unknown,
): Promise<unknown> {
  const parameters = OperationSchemas[operation].input.parse(input);
  if (transport === "sdk")
    return new TitanClient({ origin: base.origin, contextId }).call(operation, parameters);
  const headers = { "content-type": "application/json", "x-titan-context": contextId };
  if (transport === "api") {
    const response = await fetch(new URL(`/api/v1/${operation}`, base), {
      method: "POST",
      headers,
      body: JSON.stringify(parameters),
    });
    const body = await response.json();
    if (!response.ok) throw new Error(JSON.stringify(body));
    return OperationSchemas[operation].output.parse(body);
  }
  const client = new Client({ name: "registry-journey", version: "1" });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(new URL("/mcp", base), { requestInit: { headers } }),
    );
    const result = await client.callTool({
      name: OperationSchemas[operation].toolName,
      arguments: parameters,
    });
    if (result.isError) throw new Error(JSON.stringify(result));
    return OperationSchemas[operation].output.parse(result.structuredContent);
  } finally {
    await client.close();
  }
}
