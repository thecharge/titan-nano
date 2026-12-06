import { expect, test } from "bun:test";
import {
  runComposableFailureChecks,
  runFiveApiThreeMcpScriptChain,
} from "../../factories/composable-chain.ts";
import { stageGuide } from "../../factories/documentation.ts";

test("chains 5 real HTTP APIs, 3 external JSON-RPC MCP servers, a Bun script, and a template in one workflow", async () => {
  const result = await runFiveApiThreeMcpScriptChain();
  expect(result.dashboardStatus).toBe(303);
  expect(result.runState).toBe("awaiting-review");
  expect(result.stepStates).toHaveLength(10);
  expect(result.stepStates.every((entry) => entry.state === "reported")).toBe(true);
  expect(result.apiHitCounts).toEqual([1, 1, 1, 1, 1]);
  expect(result.executionOrder).toEqual([
    "api1",
    "api2",
    "api3",
    "api4",
    "api5",
    "mcp1",
    "mcp2",
    "mcp3",
  ]);
  expect(result.mcpHits).toEqual([
    ["tools/call:mcp_tool_1"],
    ["tools/call:mcp_tool_2"],
    ["tools/call:mcp_tool_3"],
  ]);
  expect(result.aggregateOutput).toContain('"aggregated":true');
  expect(result.aggregateOutput).toContain('"hasMcp3":true');
  expect(result.reportOutput).toContain("Chain summary:");
  expect(result.reportOutput).toContain("api1");
  expect(result.workflowHasApiNodes).toBe(true);
  expect(result.workflowHasScriptNode).toBe(true);
  expect(result.workflowHasTemplateNode).toBe(true);
  expect(result.runHasFinalReport).toBe(true);
}, 30000);

test("records failure cleanly on missing step bindings, mismatched pinned kinds, and failing scripts", async () => {
  const result = await runComposableFailureChecks();
  expect(result.unboundState).toBe("queued");
  expect(result.unboundOutput).toContain("missing its pinned");
  expect(result.badScriptState).toBe("queued");
  expect(result.badScriptOutput).toContain("boom");
  expect(result.rejectedKinds).toEqual(["component", "script", "template"]);
}, 20000);

test("stages the composable workflows guide", async () => {
  await stageGuide("composable-workflows", [
    "Titan executed 5 local HTTP APIs, 3 JSON-RPC 2.0 MCP servers, 1 Bun script, and 1 message template in topological order.",
    "Upstream step outputs flowed through inputMapping placeholders into downstream steps and the final report.",
  ]);
});
