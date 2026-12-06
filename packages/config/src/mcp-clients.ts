import { createHash } from "node:crypto";
import { resolve } from "node:path";
import {
  HarnessSettings,
  McpClient,
  McpClientSettings,
  OpenCodeVersionPolicy,
  ProjectSettings,
  ServerSettings,
} from "@titan/constants";
import {
  antigravityRegistration,
  claudeRegistration,
  codexConfiguration,
  codexRegistration,
  LocaleMessages,
  McpClientInspection,
  McpClientMessages,
  openCodeRegistration,
  t3CodeRegistration,
} from "@titan/messages";
import {
  type HarnessInstallInput,
  type McpClientSetupInput,
  McpClientSetupSchema,
  ProjectContextIdSchema,
} from "@titan/types";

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
    [McpClient.t3code]: { mcpServers: { titan: { url } } },
  };
  const registration = {
    [McpClient.codex]: codexRegistration,
    [McpClient.claude]: claudeRegistration,
    [McpClient.antigravity]: antigravityRegistration,
    [McpClient.opencode]: () => openCodeRegistration(origin),
    [McpClient.t3code]: () => t3CodeRegistration(origin),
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

export function harnessMcpUrl(input: HarnessInstallInput): string {
  const digest = createHash(HarnessSettings.contextHash)
    .update(
      JSON.stringify([input.client, input.origin, resolve(input.project), resolve(input.profile)]),
    )
    .digest();
  digest[6] = ((digest[6] ?? 0) & 15) | 128;
  digest[8] = ((digest[8] ?? 0) & 63) | 128;
  const hex = digest.subarray(0, 16).toString(HarnessSettings.contextEncoding);
  const context = ProjectContextIdSchema.parse(
    [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join(
      HarnessSettings.contextSeparator,
    ),
  );
  const url = new URL(ServerSettings.mcpPath, input.origin);
  url.searchParams.set(ProjectSettings.contextQuery, context);
  return url.href;
}

export function checkOpenCodeVersion(version: string) {
  const match = OpenCodeVersionPolicy.pattern.exec(version.trim());
  if (!match) throw new RangeError(LocaleMessages.uncheckedOpenCodeVersion);
  const major = Number(match[1]);
  const minor = Number(match[2]);
  const patch = Number(match[3]);
  if (major < OpenCodeVersionPolicy.minMajor || major > OpenCodeVersionPolicy.maxMajor) {
    throw new RangeError(LocaleMessages.uncheckedOpenCodeVersion);
  }
  return { version: version.trim(), major, minor, patch, checked: true };
}
