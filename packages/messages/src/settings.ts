import { FeatureControl, SettingsControl } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export const SettingsMessages = {
  title: "Settings and integrations",
  read: "Read workspace settings, defaults, field limits, and integration availability. Only workspace owners can read settings.",
  preview:
    "Check proposed workspace settings and list changes without saving. Send the revision you read.",
  update:
    "Save workspace settings with the revision you read and a request key. Reuse that key for a retry.",
  history: "Read a page of saved workspace settings with the person and time for each change.",
  previewed: "This is a preview. No settings have changed.",
  scope:
    "These controls apply to this workspace. They do not change another workspace or the server installation.",
  runtimeLimits:
    "Host, database, authentication, deployment, plugin installation, and update controls are not yet implemented here.",
  integrations:
    "GitHub, GitLab, Jira, and Slack adapters are not implemented. They cannot be enabled or given credentials here.",
  secretNotice: "Do not paste tokens, passwords, or signing secrets into these controls.",
} as const;

export function settingLabel(key: string): string {
  if (key === "dashboardPageSize") return "Items per dashboard page";
  if (key === "eventPollMs") return "Event check interval (milliseconds)";
  if (key === "eventMaxStreams") return "Open event streams on this server";
  if (key === "requestLimit") return "Requests per person in each window";
  if (key === "requestWindowMs") return "Request window (milliseconds)";
  if (key === "catalogWritesEnabled") return "Catalog changes";
  if (key === "skillDiscoveryEnabled") return "Skill discovery";
  if (key === "eventsEnabled") return "Event reads and streams";
  return key;
}
export function settingHelp(key: string): string {
  if (key === "dashboardPageSize")
    return "The number of catalog items on each dashboard page. This takes effect on the next page load.";
  if (key === "eventPollMs")
    return "The wait between empty event reads. Open streams check for saved changes within 250 milliseconds. No reconnect or server restart is needed.";
  if (key === "eventMaxStreams")
    return "The maximum open event streams on this server for this workspace. Lowering it blocks new streams until enough existing streams close.";
  if (key === "requestLimit")
    return "The shared limit for each person in this workspace. API, MCP, SDK, dashboard operations, and stream reads use the same count. Basic health checks remain available.";
  if (key === "requestWindowMs")
    return "The length of each request window. Counts survive server replacement. Saved changes apply to the next request without a restart.";
  return key;
}
export function settingField(
  key: string,
  value: number,
  minimum: number,
  maximum: number,
  fallback: number,
  active: number,
): string {
  return `<div class="field"><label for="setting-${escapeDashboard(key)}">${escapeDashboard(settingLabel(key))}</label><input id="setting-${escapeDashboard(key)}" name="${escapeDashboard(key)}" aria-describedby="setting-help-${escapeDashboard(key)}" type="number" min="${minimum}" max="${maximum}" value="${value}" required><p id="setting-help-${escapeDashboard(key)}">${escapeDashboard(settingHelp(key))}</p><small>Active: ${active}. Proposed: ${value}. Default: ${fallback}. Range: ${minimum} to ${maximum}.</small></div>`;
}
export function settingsPanel(
  revision: number,
  fields: string,
  history: string,
  notice: string,
  search: string,
): string {
  return `<section aria-label="${SettingsMessages.title}"><h2>${SettingsMessages.title}</h2><p>${SettingsMessages.scope}</p><p role="status">${escapeDashboard(notice)}</p><form method="get" action="/dashboard"><input type="hidden" name="view" value="${SettingsControl.view}"><label>Find a setting<input name="settingsSearch" value="${escapeDashboard(search)}"></label><button>Search</button></form><p>Saved version: ${revision}. Source: ${revision ? "Workspace" : "Default"}.</p><form method="post" action="/dashboard/settings.update" data-settings-form><input type="hidden" name="expectedRevision" value="${revision}"><input type="hidden" name="requestKey" value="${crypto.randomUUID()}">${fields}<button formaction="/dashboard/settings.preview">Preview changes</button><button>Save settings</button></form><h3>Saved changes</h3>${history}<h3>Integrations</h3><p>${SettingsMessages.integrations}</p><p>${SettingsMessages.secretNotice}</p><h3>Other server settings</h3><p>${SettingsMessages.runtimeLimits}</p></section>`;
}
export function settingsHistoryRow(
  revision: number,
  actor: string,
  time: string,
  values: string,
): string {
  return `<details><summary>Version ${revision}: ${escapeDashboard(time)}</summary><p>Changed by ${escapeDashboard(actor)}</p><pre><code>${escapeDashboard(values)}</code></pre></details>`;
}
export function hiddenSetting(key: string, value: number): string {
  return `<input type="hidden" name="${escapeDashboard(key)}" value="${value}">`;
}

export function featureField(key: string, value: boolean, active: boolean): string {
  return `<div class="field"><label for="setting-${escapeDashboard(key)}">${escapeDashboard(settingLabel(key))}</label><select id="setting-${escapeDashboard(key)}" name="${escapeDashboard(key)}"><option value="${FeatureControl.on}"${value ? " selected" : ""}>On</option><option value="${FeatureControl.off}"${value ? "" : " selected"}>Off</option></select><small>Active: ${active ? "On" : "Off"}. Default: On. Changes apply without restarting Titan. Settings and saved data remain available.</small></div>`;
}
