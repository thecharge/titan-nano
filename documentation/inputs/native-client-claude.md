# Use Titan with Claude Code

Titan exposes a Model Context Protocol (MCP) endpoint at `/mcp`. MCP lets a client discover tools and call them with checked arguments. The current server binds to the local loopback address. Start Titan and check the target address before you register it. The local endpoint acts with the configured server identity.

## Print the setup

Run this command from the repository root:

```sh
bun run titan client-config claude http://127.0.0.1:7733
```

This command prints the native configuration, registration command, and inspection command. It does not change client files or connect to PostgreSQL. It rejects credentials, query strings, and path segments in the server origin.

## Register and inspect Titan

These commands change your client profile. Use them only after you check the server address.

```sh
claude mcp add --transport http --scope user titan http://127.0.0.1:7733/mcp
claude mcp get titan
```

Registration alone does not prove a connection or a tool call. Ask the client to list Titan skills after it connects. The MCP tool is `skills_list`. The matching API operation is `skills.list`. OpenAPI records each MCP tool name in `x-titan-mcp-tool`. Read-only tool annotations do not grant library write access.

## Read the test boundary

The test uses temporary client profiles and synthetic records. A local deterministic fixture replaces the model provider. Claude can discover deferred tools through its tool search. Antigravity loads the skill list tool before use in this fixture. The test grants that tool access only in the temporary profile. The fixture can read its own readiness file during client startup. No external model quality or native desktop interface is tested here. The report does not establish complete Titan v2 delivery.

See the [official client instructions](https://code.claude.com/docs/en/mcp). See the [MCP transport rules](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

{{results}}
