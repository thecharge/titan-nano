export const McpClientMessages = {
  usage:
    "Use client-config <codex|claude|antigravity|opencode|t3code> <server-origin> to print the local MCP setup. This command does not change client settings.",
  scope:
    "This setup grants the client the local server identity. Check the target server before registration.",
} as const;

export function codexConfiguration(url: string): string {
  return `[mcp_servers.titan]\nurl = ${JSON.stringify(url)}\n`;
}

export function codexRegistration(url: string): readonly string[] {
  return ["codex", "mcp", "add", "titan", "--url", url];
}

export function claudeRegistration(url: string): readonly string[] {
  return ["claude", "mcp", "add", "--transport", "http", "--scope", "user", "titan", url];
}

export function antigravityRegistration(url: string): readonly string[] {
  return ["agy", "mcp", "add", "--type", "http", "titan", url];
}

export const McpClientInspection = {
  codex: ["codex", "mcp", "get", "titan", "--json"],
  claude: ["claude", "mcp", "get", "titan"],
  antigravity: ["agy", "mcp", "list"],
  opencode: ["opencode", "mcp", "list"],
  t3code: ["bun", "run", "titan", "client-mode", "status", "<project-folder>"],
} as const;

export function openCodeRegistration(origin: string): readonly string[] {
  return [
    "bun",
    "run",
    "titan",
    "client-install",
    "opencode",
    origin,
    "<project-folder>",
    "<profile-home>",
  ];
}

export function t3CodeRegistration(origin: string): readonly string[] {
  return [
    "bun",
    "run",
    "titan",
    "client-install",
    "t3code",
    origin,
    "<project-folder>",
    "<profile-home>",
  ];
}
