# Use Titan with Codex

Titan exposes a Model Context Protocol (MCP) endpoint at `/mcp`. MCP lets a client discover tools and call them with checked arguments. The current server binds to the local loopback address. Start Titan and check the target address before you register it. The local endpoint acts with the configured server identity.

## Print the setup

Run this command from the repository root:

```sh
bun run titan client-config codex http://127.0.0.1:7733
```

This command prints the native configuration, registration command, and inspection command. It does not change client files or connect to PostgreSQL. It rejects credentials, query strings, and path segments in the server origin.

## Register and inspect Titan

These commands change your client profile. Use them only after you check the server address.

```sh
codex mcp add titan --url http://127.0.0.1:7733/mcp
codex mcp get titan --json
```

Registration alone does not prove a connection or a tool call. Ask the client to list Titan skills after it connects. The MCP tool is `skills_list`. The matching API operation is `skills.list`. OpenAPI records each MCP tool name in `x-titan-mcp-tool`. Read-only tool annotations do not grant library write access.

## Read the test boundary

The test uses temporary client profiles and synthetic records. A local deterministic fixture replaces the model provider. Claude can discover deferred tools through its tool search. Antigravity loads the skill list tool before use in this fixture. The test grants that tool access only in the temporary profile. The fixture can read its own readiness file during client startup. No external model quality or native desktop interface is tested here. The report does not establish complete Titan v2 delivery.

See the [official client instructions](https://learn.chatgpt.com/docs/extend/mcp?surface=cli). See the [MCP transport rules](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

## Test results

Producer: `native-client-codex`.

Installed client: codex-cli 0.174.0. The client registered Titan in a temporary profile and discovered its tools over Streamable HTTP. A deterministic local model fixture selected the skill list tool from the tools seen by that client. The real Titan server read the skill catalog from PostgreSQL. The client returned the catalog marker to the model fixture. This test does not measure live model choices or model quality. User profiles and provider credentials were not used.

Runtime: Bun 1.4.5.

Input SHA-256: `4f57a7916452e7add495158489de56eb499c9c01be3f86797984734374ed8e5e`.

This output remains staged. The complete documentation gate has not passed.
