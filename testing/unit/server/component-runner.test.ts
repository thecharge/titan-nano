import { expect, test } from "bun:test";
import { Component, ComponentJobState } from "@titan/constants";
import { runComponentRunnerChecks } from "../../factories/component-runner-unit.ts";

test("dispatches script, HTTP API, MCP non-JSON fallback, HTTP errors, and unsupported component types", async () => {
  const result = await runComponentRunnerChecks();
  expect(result.passedScript.state).toBe(ComponentJobState.completed);
  expect(result.passedScript.output?.trim()).toBe("ok");
  expect(result.failedScript.state).toBe(ComponentJobState.failed);
  expect(result.failedScript.error).toContain("err");
  expect(result.mcpPlain.state).toBe(ComponentJobState.completed);
  expect(result.mcpPlain.output).toContain('"input":"not-valid-json"');
  expect(result.badStatus.state).toBe(ComponentJobState.failed);
  expect(result.badStatus.error).toBe("bad gateway");
  expect(result.unreachable.state).toBe(ComponentJobState.failed);
  expect(result.unreachable.error).toBeTruthy();
  expect(result.unsupported.state).toBe(ComponentJobState.failed);
  expect(result.unsupported.error).toBe(Component.mcpStdio);
});
