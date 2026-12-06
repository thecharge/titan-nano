import {
  CatalogKind,
  Component,
  OperationName,
  RunOperations,
  WorkflowStepKind,
} from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import {
  type CatalogContent,
  CatalogResultSchema,
  type PinnedReference,
  RunResultSchema,
  type WorkflowStep,
} from "@titan/types";
import { serverFixture } from "./server.ts";

function startMockApi(label: string, log: string[]) {
  const hits: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const route = request.headers.get("x-titan-route") ?? "default";
      const body = await request.text();
      hits.push(`${route}:${body}`);
      log.push(label);
      return Response.json({ source: label, route, received: JSON.parse(body) });
    },
  });
  return { server, hits, url: `http://127.0.0.1:${server.port}/invoke` };
}

function startMockMcp(label: string, log: string[]) {
  const hits: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const rpc = (await request.json()) as Record<string, unknown>;
      const params = (rpc.params ?? {}) as Record<string, unknown>;
      const method = String(rpc.method ?? "");
      const name = String(params.name ?? "");
      hits.push(`${method}:${name}`);
      log.push(label);
      return Response.json({
        jsonrpc: "2.0",
        id: 1,
        result: { mcpServer: label, tool: name, echo: params.arguments },
      });
    },
  });
  return { server, hits, url: `http://127.0.0.1:${server.port}/mcp` };
}

async function rejectMismatchedKind(
  client: TitanClient,
  label: string,
  step: WorkflowStep,
): Promise<boolean> {
  try {
    await createItem(client, `wrong-${label}-wf`, {
      kind: CatalogKind.workflow,
      title: `Mismatched ${label} kind`,
      steps: [step],
    });
    return false;
  } catch {
    return true;
  }
}

async function collectRejectedKinds(
  client: TitanClient,
  skill: PinnedReference,
): Promise<string[]> {
  const rejectedKinds: string[] = [];
  const cases: readonly [string, WorkflowStep][] = [
    [
      "component",
      {
        key: "bad_comp",
        skill,
        persona: null,
        after: [],
        stepKind: WorkflowStepKind.component,
        component: skill,
      },
    ],
    [
      "script",
      {
        key: "bad_script",
        skill,
        persona: null,
        after: [],
        stepKind: WorkflowStepKind.script,
        script: skill,
      },
    ],
    [
      "template",
      {
        key: "bad_tpl",
        skill,
        persona: null,
        after: [],
        stepKind: WorkflowStepKind.template,
        template: skill,
      },
    ],
  ];
  for (const [label, step] of cases) {
    if (await rejectMismatchedKind(client, label, step)) rejectedKinds.push(label);
  }
  return rejectedKinds;
}

async function createItem(client: TitanClient, requestKey: string, content: CatalogContent) {
  const res = CatalogResultSchema.parse(
    await client.call(OperationName.create, { requestKey, content }),
  );
  return { id: res.result.id, revision: res.result.revision };
}

async function buildChainCatalog(
  client: TitanClient,
  apis: readonly ReturnType<typeof startMockApi>[],
  mcpServers: readonly ReturnType<typeof startMockMcp>[],
) {
  const skill = await createItem(client, "chain-skill", {
    kind: CatalogKind.skill,
    title: "Chain orchestrator skill",
    instructions: "Orchestrate chained API, MCP, script, and template steps.",
    dependencies: [],
  });
  const apiRefs = [];
  for (let index = 0; index < apis.length; index += 1) {
    const api = apis[index];
    if (!api) continue;
    apiRefs.push(
      await createItem(client, `chain-api-${index + 1}`, {
        kind: CatalogKind.component,
        schemaVersion: 1,
        title: `Mock API ${index + 1}`,
        instructions: `Call external HTTP API ${index + 1}.`,
        connection: {
          type: Component.api,
          endpoint: api.url,
          command: "",
          args: [],
          language: "",
          code: "",
          timeoutMs: 5000,
          concurrency: 2,
        },
        settings: [],
        routes: [{ key: `call_api_${index + 1}`, target: "/invoke", description: "Invoke API" }],
      }),
    );
  }
  const mcpRefs = [];
  for (let index = 0; index < mcpServers.length; index += 1) {
    const mcp = mcpServers[index];
    if (!mcp) continue;
    mcpRefs.push(
      await createItem(client, `chain-mcp-${index + 1}`, {
        kind: CatalogKind.component,
        schemaVersion: 1,
        title: `External MCP ${index + 1}`,
        instructions: `Call external MCP server ${index + 1} over JSON-RPC.`,
        connection: {
          type: Component.mcpHttp,
          endpoint: mcp.url,
          command: "",
          args: [],
          language: "",
          code: "",
          timeoutMs: 5000,
          concurrency: 2,
        },
        settings: [],
        routes: [{ key: `mcp_tool_${index + 1}`, target: "/mcp", description: "Invoke MCP tool" }],
      }),
    );
  }
  const script = await createItem(client, "chain-script", {
    kind: CatalogKind.script,
    schemaVersion: 1,
    title: "Aggregate 5 APIs and 3 MCPs",
    instructions: "Read upstream chained payload and emit summary JSON.",
    language: "typescript",
    code: 'const text = await Bun.stdin.text(); const data = JSON.parse(text); console.log(JSON.stringify({ aggregated: true, keys: Object.keys(data).length, hasMcp3: String(data.mcp3).includes("mcp3") }));',
  });
  const template = await createItem(client, "chain-template", {
    kind: CatalogKind.template,
    schemaVersion: 1,
    title: "Chained delivery report",
    format: "markdown",
    body: "Chain summary: {{summary}} | Source API1: {{api1}}",
    fields: [
      { key: "summary", type: "string" },
      { key: "api1", type: "string" },
    ],
  });
  return { skill, apiRefs, mcpRefs, script, template };
}

export async function runFiveApiThreeMcpScriptChain() {
  const executionOrder: string[] = [];
  const apis = [1, 2, 3, 4, 5].map((index) => startMockApi(`api${index}`, executionOrder));
  const mcpServers = [1, 2, 3].map((index) => startMockMcp(`mcp${index}`, executionOrder));
  const fixture = await serverFixture();
  try {
    const client = new TitanClient({ origin: fixture.server.url.origin });
    const { skill, apiRefs, mcpRefs, script, template } = await buildChainCatalog(
      client,
      apis,
      mcpServers,
    );
    const steps = [
      ...mcpRefs.map((ref, idx) => ({
        key: `mcp${idx + 1}`,
        skill,
        persona: null,
        after: idx === 0 ? ["api5"] : [`mcp${idx}`],
        stepKind: WorkflowStepKind.component,
        component: ref,
        route: `mcp_tool_${idx + 1}`,
        inputMapping:
          idx === 0
            ? { fromApi5: "{{steps.api5.output}}" }
            : { prevMcp: `{{steps.mcp${idx}.output}}` },
      })),
      ...apiRefs.map((ref, idx) => ({
        key: `api${idx + 1}`,
        skill,
        persona: null,
        after: idx === 0 ? [] : [`api${idx}`],
        stepKind: WorkflowStepKind.component,
        component: ref,
        route: `call_api_${idx + 1}`,
        inputMapping:
          idx === 0 ? { seed: "titan-v2-chain" } : { prev: `{{steps.api${idx}.output}}` },
      })),
      {
        key: "aggregate",
        skill,
        persona: null,
        after: ["mcp3"],
        stepKind: WorkflowStepKind.script,
        script,
        inputMapping: { mcp3: "{{steps.mcp3.output}}", api1: "{{steps.api1.output}}" },
      },
      {
        key: "report",
        skill,
        persona: null,
        after: ["aggregate"],
        stepKind: WorkflowStepKind.template,
        template,
        inputMapping: { summary: "{{steps.aggregate.output}}", api1: "{{steps.api1.output}}" },
      },
    ];
    const workflow = await createItem(client, "chain-workflow", {
      kind: CatalogKind.workflow,
      title: "5 APIs + 3 MCPs + Script + Template Chain",
      steps,
    });
    const started = RunResultSchema.parse(
      await client.call(RunOperations.start, {
        requestKey: "chain-run-start",
        workflow,
        brief: "Execute 5 APIs, 3 external MCP servers, script aggregation, and template report.",
      }),
    );
    const activeRunHtml = await (
      await fetch(new URL(`/dashboard?view=runs&id=${started.result.id}`, fixture.server.url))
    ).text();
    const form = new URLSearchParams({ id: started.result.id, requestKey: "chain-run-exec" });
    const post = await fetch(
      new URL(`/dashboard/${RunOperations.executeChain}`, fixture.server.url),
      {
        method: "POST",
        headers: {
          origin: fixture.server.url.origin,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
        redirect: "manual",
      },
    );
    const executed = RunResultSchema.parse(
      await client.call(RunOperations.read, { id: started.result.id }),
    );
    const workflowHtml = await (
      await fetch(new URL(`/dashboard?kind=workflow&id=${workflow.id}`, fixture.server.url))
    ).text();
    const runHtml = await (
      await fetch(new URL(`/dashboard?view=runs&id=${started.result.id}`, fixture.server.url))
    ).text();
    return {
      dashboardStatus: post.status,
      runState: executed.result.state,
      stepStates: executed.result.steps.map((s) => ({ key: s.key, state: s.state })),
      apiHitCounts: apis.map((entry) => entry.hits.length),
      mcpHits: mcpServers.map((entry) => entry.hits),
      executionOrder,
      aggregateOutput: executed.result.steps.find((s) => s.key === "aggregate")?.output ?? "",
      reportOutput: executed.result.steps.find((s) => s.key === "report")?.output ?? "",
      workflowHasApiNodes: workflowHtml.includes("API/MCP: api1 / call_api_1"),
      workflowHasScriptNode: workflowHtml.includes("Script: aggregate"),
      workflowHasTemplateNode: workflowHtml.includes("Template: report"),
      runHasFinalReport:
        runHtml.includes("Chain summary:") && activeRunHtml.includes("Run automated chain steps"),
    };
  } finally {
    for (const api of apis) api.server.stop(true);
    for (const mcp of mcpServers) mcp.server.stop(true);
    await fixture.close();
  }
}

export async function runComposableFailureChecks() {
  const fixture = await serverFixture();
  try {
    const client = new TitanClient({ origin: fixture.server.url.origin });
    const skill = await createItem(client, "fail-skill", {
      kind: CatalogKind.skill,
      title: "Failure check skill",
      instructions: "Test missing bindings and failed script step.",
      dependencies: [],
    });
    const badScript = await createItem(client, "fail-script", {
      kind: CatalogKind.script,
      schemaVersion: 1,
      title: "Exit nonzero script",
      instructions: "Always fail for failure branch verification.",
      language: "typescript",
      code: 'console.error("boom"); process.exit(1);',
    });
    const missingBindingWorkflow = await createItem(client, "missing-binding-wf", {
      kind: CatalogKind.workflow,
      title: "Missing binding workflow",
      steps: [
        { key: "unbound", skill, persona: null, after: [], stepKind: WorkflowStepKind.component },
      ],
    });
    const badScriptWorkflow = await createItem(client, "bad-script-wf", {
      kind: CatalogKind.workflow,
      title: "Failing script workflow",
      steps: [
        {
          key: "fail_step",
          skill,
          persona: null,
          after: [],
          stepKind: WorkflowStepKind.script,
          script: badScript,
        },
      ],
    });
    const rejectedKinds = await collectRejectedKinds(client, skill);
    const results = [];
    for (const [label, workflow] of [
      ["unbound", missingBindingWorkflow],
      ["bad_script_run", badScriptWorkflow],
    ] as const) {
      const started = RunResultSchema.parse(
        await client.call(RunOperations.start, {
          requestKey: `fail-start-${label}`,
          workflow,
          brief: `Test ${label}.`,
        }),
      );
      const executed = RunResultSchema.parse(
        await client.call(RunOperations.executeChain, {
          id: started.result.id,
          requestKey: `fail-exec-${label}`,
        }),
      );
      results.push({
        label,
        state: executed.result.state,
        output: executed.result.steps[0]?.output ?? "",
      });
    }
    return {
      unboundState: results[0]?.state ?? "",
      unboundOutput: results[0]?.output ?? "",
      badScriptState: results[1]?.state ?? "",
      badScriptOutput: results[1]?.output ?? "",
      rejectedKinds,
    };
  } finally {
    await fixture.close();
  }
}
