import { McpClient, McpClientSettings, ServerSettings } from "@titan/constants";
import {
  antigravityRegistration,
  claudeRegistration,
  codexConfiguration,
  codexRegistration,
  McpClientInspection,
  McpClientMessages,
  openCodeRegistration,
} from "@titan/messages";
import { type McpClientSetupInput, McpClientSetupSchema } from "@titan/types";

export function mcpClientSetup(input: McpClientSetupInput) {
  const { client, origin } = McpClientSetupSchema.parse(input);
  const url = new URL(ServerSettings.mcpPath, origin).href;
  const configurations = {
    [McpClient.codex]: codexConfiguration(url),
    [McpClient.claude]: { mcpServers: { titan: { type: McpClientSettings.http, url } } },
    [McpClient.antigravity]: { mcpServers: { titan: { serverUrl: url } } },
    [McpClient.opencode]: {
      mcp: {
        titan: {
          type: McpClientSettings.remote,
          url,
          enabled: true,
          ...(ServerSettings.localHosts.has(new URL(origin).hostname) ? { oauth: false } : {}),
        },
      },
    },
  };
  const registration = {
    [McpClient.codex]: codexRegistration,
    [McpClient.claude]: claudeRegistration,
    [McpClient.antigravity]: antigravityRegistration,
    [McpClient.opencode]: () => openCodeRegistration(origin),
  };
  return {
    client,
    url,
    notice: McpClientMessages.scope,
    configuration: configurations[client],
    registration: registration[client](url),
    inspection: McpClientInspection[client],
  };
}
