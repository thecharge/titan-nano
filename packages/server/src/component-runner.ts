import {
  Component,
  ComponentJobState,
  ComponentRuntimeLimits,
  RunChainSettings,
  ScriptExecutionStatus,
} from "@titan/constants";
import type { ComponentDispatchOutcome } from "@titan/types";
import { runBoundScript } from "./script-runner.ts";

export async function dispatchComponent(
  connectionType: string,
  endpoint: string,
  language: string,
  code: string,
  routeKey: string,
  payload: string,
  timeoutMs: number,
): Promise<ComponentDispatchOutcome> {
  if (connectionType === Component.script) {
    const result = await runBoundScript(language.trim().toLowerCase(), code, payload, timeoutMs);
    const ok = result.status === ScriptExecutionStatus.completed;
    return {
      state: ok ? ComponentJobState.completed : ComponentJobState.failed,
      output: ok ? result.stdout : null,
      error: ok ? null : result.stderr,
    };
  }
  if (connectionType === Component.api) {
    return dispatchHttpComponent(endpoint, routeKey, payload, timeoutMs, false);
  }
  if (connectionType === Component.mcpHttp) {
    return dispatchHttpComponent(
      endpoint,
      routeKey,
      mcpCallBody(routeKey, payload),
      timeoutMs,
      true,
    );
  }
  return {
    state: ComponentJobState.failed,
    output: null,
    error: connectionType,
  };
}

function mcpCallBody(toolName: string, payload: string): string {
  const parsed = parseArguments(payload);
  return JSON.stringify({
    jsonrpc: RunChainSettings.jsonRpcVersion,
    id: 1,
    method: RunChainSettings.mcpToolMethod,
    params: { name: toolName, arguments: parsed },
  });
}

function parseArguments(payload: string): unknown {
  try {
    return JSON.parse(payload);
  } catch {
    return { input: payload };
  }
}

async function dispatchHttpComponent(
  endpoint: string,
  routeKey: string,
  body: string,
  timeoutMs: number,
  mcp: boolean,
): Promise<ComponentDispatchOutcome> {
  try {
    const headers: Record<string, string> = {
      [ComponentRuntimeLimits.contentTypeHeader]: ComponentRuntimeLimits.jsonMime,
      [ComponentRuntimeLimits.routeHeader]: routeKey,
    };
    if (mcp) headers[RunChainSettings.acceptHeader] = RunChainSettings.mcpAccept;
    const reply = await fetch(endpoint, {
      method: ComponentRuntimeLimits.postMethod,
      headers,
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await reply.text();
    return reply.ok
      ? { state: ComponentJobState.completed, output: text, error: null }
      : { state: ComponentJobState.failed, output: null, error: text };
  } catch (error) {
    return {
      state: ComponentJobState.failed,
      output: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}
