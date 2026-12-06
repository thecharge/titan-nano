import {
  Component,
  ComponentJobState,
  ComponentRuntimeLimits,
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
  if (connectionType === Component.api || connectionType === Component.mcpHttp) {
    return dispatchHttpComponent(endpoint, routeKey, payload, timeoutMs);
  }
  return {
    state: ComponentJobState.failed,
    output: null,
    error: connectionType,
  };
}

async function dispatchHttpComponent(
  endpoint: string,
  routeKey: string,
  payload: string,
  timeoutMs: number,
): Promise<ComponentDispatchOutcome> {
  try {
    const reply = await fetch(endpoint, {
      method: ComponentRuntimeLimits.postMethod,
      headers: {
        [ComponentRuntimeLimits.contentTypeHeader]: ComponentRuntimeLimits.jsonMime,
        [ComponentRuntimeLimits.routeHeader]: routeKey,
      },
      body: payload,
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
