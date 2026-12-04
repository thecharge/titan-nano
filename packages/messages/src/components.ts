import { Component } from "@titan/constants";
import { escapeDashboard } from "./html.ts";

export function componentDraft() {
  return {
    kind: Component.kind,
    schemaVersion: Component.version,
    title: "New component",
    instructions: "Describe what this component does and the access it needs.",
    connection: {
      type: Component.api,
      endpoint: "https://example.invalid/api",
      command: "",
      args: [],
      language: "",
      code: "",
      timeoutMs: Component.defaultTimeoutMs,
      concurrency: 1,
    },
    settings: [],
    routes: [],
  };
}
export function componentFields(serialized: string): string {
  const connection = JSON.parse(serialized);
  return `<fieldset data-component-source><legend>Connection settings</legend><p>Save API adapters, MCP servers, or scripts here. This version saves drafts only. Routing and execution are not ready.</p><p>Use secret references for credentials. Do not enter secrets in URLs, commands, arguments, or code.</p><label>Component type<select data-component-part="type" aria-label="Component type">${Component.types.map((type) => `<option value="${type}"${connection.type === type ? " selected" : ""}>${componentType(type)}</option>`).join("")}</select></label>${componentInput("endpoint", "Server URL", connection.endpoint)}${componentInput("command", "Program", connection.command)}${componentInput("args", "Arguments, one per line", connection.args.join("\n"), true)}${componentInput("language", "Script language", connection.language)}${componentInput("code", "Script source", connection.code, true)}${componentInput("timeoutMs", "Time limit in milliseconds", String(connection.timeoutMs))}${componentInput("concurrency", "Maximum active calls", String(connection.concurrency))}<textarea hidden data-field="connection" data-value-type="json">${escapeDashboard(JSON.stringify(connection))}</textarea></fieldset>`;
}
function componentInput(key: string, label: string, value: string, multiline = false): string {
  return `<label>${label}${multiline ? `<textarea data-component-part="${key}" aria-label="${label}">${escapeDashboard(value)}</textarea>` : `<input data-component-part="${key}" aria-label="${label}" value="${escapeDashboard(value)}">`}</label>`;
}
export function componentType(type: string): string {
  const names: Record<string, string> = {
    api: "API adapter",
    "mcp-http": "MCP server over HTTP",
    "mcp-stdio": "MCP server over standard input and output",
    script: "Script",
  };
  return names[type] ?? type;
}
export function componentPreview(
  title: string,
  type: string,
  instructions: string,
  routes: string,
): string {
  return `<article class="article" aria-label="Component preview"><h3>${escapeDashboard(title)}</h3><p>${escapeDashboard(componentType(type))} / Draft configuration</p><p>${escapeDashboard(instructions)}</p><p>Routing, execution, secret resolution, and live connection checks are not ready. Saving this draft starts no process and contacts no server.</p><h4>Declared routes</h4><pre tabindex="0"><code>${escapeDashboard(routes)}</code></pre></article>`;
}
