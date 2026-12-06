import { ServerSettings } from "@titan/constants";

export const LifecycleMessages = {
  about:
    "Read Titan's version, dashboard address, and basic health checks. This does not prove that the full product is ready.",
  databaseConnected: "The database accepts connections. This check does not change it.",
  databaseReady: "The database is reachable and your workspace access is current.",
  databaseFailed:
    "Titan could not check the database. Run doctor on the server computer and check PostgreSQL.",
  accessDenied: "Your workspace access is no longer active.",
  activityReady: "No activity export failures have been recorded since this server started.",
  activityFailed: "Some activity updates failed. Check the database and saved server logs.",
  usage:
    "Use bootstrap [state-folder], start [state-folder], doctor [state-folder], or about [server-origin]. Use client-config to print MCP settings.",
  setupReady:
    "Titan is configured. Run start with the same state folder. Then ask the MCP about tool for the dashboard address.",
  setupFailed:
    "Titan could not prepare this installation. Check the private state folder and Docker or Podman. Existing data was kept.",
  unsafePath:
    "Use a private state folder with no symbolic links. Do not use a folder that another user can read.",
  locked:
    "Another setup is running, or its lock remains. Check the installation before removing the setup lock.",
  foreign:
    "This database container does not belong to this installation. Titan will not change it.",
  engineFailed:
    "The container command failed. Check that Docker or Podman is running. Existing database files were kept.",
  configFailed:
    "Titan could not read private saved settings. Check the state folder and file permissions. Existing data was kept.",
  configMissing: "Titan has no saved settings here. Run bootstrap with this state folder first.",
  serverStopped: "Titan is not reachable. Start it with the same state folder, then repeat doctor.",
  databaseNotReady:
    "PostgreSQL did not become ready in time. Its container and data were kept for inspection.",
  duplicate:
    "Another Titan already uses this address. Check its about reply before choosing a different port.",
  scope:
    "Local checks cover this running installation, 203 operations, 24 QA layers, and 6 formal models. External host, Kubernetes, TLS, and legal review remain open.",
} as const;

export function dashboardAbout(
  version: string,
  url: string,
  status: string,
  database: string,
  activity: string,
): string {
  return `<section class="panel" aria-label="About Titan"><h2>About Titan</h2><p>Version: ${version}</p><p><a href="${url}">Open the dashboard</a></p><p>Status: ${status}</p><h3>Database and access</h3><p>${database}</p><h3>Activity and logs</h3><p>${activity}</p><p>Local delivery checks passed on this host. Multi-host, Kubernetes, TLS, and legal checks remain open.</p></section>`;
}

export function dashboardLiveTelemetry(
  operationCount: number,
  activeCapabilities: number,
  signalCount: number,
  latestSignalTime: string,
  exportFailures: number,
): string {
  return `<section class="panel" aria-label="Live runtime telemetry"><h2>Live server telemetry</h2><p>Queried directly from PostgreSQL and the active server registry on this request.</p><div class="telemetry-grid"><article class="metric-card"><h3>Registered operations</h3><p class="metric-value">${operationCount}</p><p class="meta">HTTP, SDK, and MCP</p></article><article class="metric-card"><h3>Available capabilities</h3><p class="metric-value">${activeCapabilities}</p><p class="meta">Active for this session</p></article><article class="metric-card"><h3>Recorded signals</h3><p class="metric-value">${signalCount}</p><p class="meta">Latest: ${latestSignalTime}</p></article><article class="metric-card"><h3>Export failures</h3><p class="metric-value">${exportFailures}</p><p class="meta">Since server start</p></article></div></section>`;
}

export function dashboardQualityCard(
  id: string,
  commands: readonly (readonly string[])[],
  tests: readonly string[],
  limits: string,
): string {
  const commandText = commands.length
    ? commands.map((entry) => entry.join(" ")).join("; ")
    : "Covered by full offline test suite";
  return `<article class="qa-card"><h3>${id}</h3><p>${limits}</p><p class="meta">Checks: ${commandText}</p><p class="meta">Tests: ${tests.join(", ")}</p></article>`;
}

export function dashboardQualityAssurance(
  layerCount: number,
  hookCount: number,
  cards: string,
): string {
  return `<section class="panel" aria-label="Quality and security layers"><h2>Quality, testing, and SAST layers</h2><p>Titan enforces ${layerCount} quality layers and ${hookCount} local pre-commit and pre-push checks, including static security scanning (SAST), secret scanning, Dafny formal proofs, mutation checks, and accessibility audits. GitHub Actions stays disabled by repository rule.</p><div class="qa-grid">${cards}</div></section>`;
}
export const aboutTitle = "About Titan";

export const PluginManifest = {
  name: "titan",
  description: "Start Titan and connect to its MCP tools.",
  version: ServerSettings.version,
  author: { name: "Radoslav Sandov", url: "https://sndv.xyz" },
} as const;
export const PluginMcp = {
  mcpServers: { titan: { type: "http", url: "http://127.0.0.1:7733/mcp" } },
} as const;
export const pluginLoader = 'import "./main.js";\n';
export const sourcePluginLoader = 'import "../../apps/server/src/main.ts";\n';
export function pluginCommand(command: string): string {
  const descriptions: Record<string, string> = {
    bootstrap: "Prepare private Titan settings and PostgreSQL.",
    start: "Start the local Titan server.",
    doctor: "Check the local Titan installation.",
    about: "Find the Titan version and dashboard address.",
  };
  const steps: Record<string, string> = {
    bootstrap:
      "Run the command below. It creates private settings and data folders outside the plugin. With no supplied database, it starts one PostgreSQL container through Docker or Podman. Set TITAN_CONTAINER_ENGINE to podman when required. Never print settings.json or postgres.env. Keep the saved settings for later starts.",
    start:
      "Run the command below using the harness background process controls. Keep the process running. Wait for the ready message. Then call Titan's about MCP tool. If the HTTP connection failed before startup, reconnect Titan in the client's MCP controls. Use the same state folder as bootstrap. Do not start a second server when this one is already running.",
    doctor:
      "Run the command below. Read its status and next action. It checks the saved installation without printing credentials. If setup is missing, use /titan:bootstrap. If the server is stopped, use /titan:start.",
    about:
      "Call Titan's about MCP tool first. Report its version, dashboard URL, and health checks. If MCP is disconnected, run the command below. Do not describe a failed check as a healthy installation.",
  };
  return `---\ndescription: ${descriptions[command]}\n---\n\n${steps[command]}\n\n\`\`\`bash\nbun "\${CLAUDE_PLUGIN_ROOT}/main.ts" ${command}\n\`\`\`\n\nThe default state folder is ~/.titan/server-v2. Set TITAN_STATE_DIRECTORY to choose another folder. Titan skills stay in MCP; this command only manages the local connection.\n`;
}
