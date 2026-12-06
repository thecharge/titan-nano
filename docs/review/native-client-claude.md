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

## Test results

Producer: `native-client-claude`.

Installed client: 2.1.336 (Claude Code). The client registered Titan in a temporary profile and discovered its tools over Streamable HTTP. A deterministic local model fixture selected the skill list tool from the tools seen by that client. The real Titan server read the skill catalog from PostgreSQL. The client returned the catalog marker to the model fixture. This test does not measure live model choices or model quality. User profiles and provider credentials were not used.

Runtime: Bun 1.4.5.

Input SHA-256: `1c3d8b10b250631c601b9dac8bd2ba6d5458775d27e05b73c5d38f97ca105688`.

This output remains staged. The complete documentation gate has not passed.
