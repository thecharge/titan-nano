import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { mcpClientSetup } from "@titan/config";
import { readResponseBytes } from "@titan/streams";
import { ClientMcpRequestSchema, ClientModelRequestSchema, type McpClientName } from "@titan/types";
import { isolatedClientCommand } from "./mcp-clients.ts";

function event(type: string, data: unknown): string {
  return `event: ${type}\ndata: ${JSON.stringify(data)}\n\n`;
}

function codexResponse(name: string | undefined, complete: boolean, model: string) {
  const call = !complete && name !== undefined;
  const item = call
    ? {
        id: "fc_fixture",
        type: "function_call",
        call_id: "call_fixture",
        namespace: "mcp__titan",
        name: name?.replace("mcp__titan__", ""),
        arguments: "{}",
        status: "completed",
      }
    : {
        id: "msg_fixture",
        type: "message",
        role: "assistant",
        status: "completed",
        content: [{ type: "output_text", text: "TITAN_FIXTURE_COMPLETE", annotations: [] }],
      };
  const response = {
    id: "resp_fixture",
    object: "response",
    created_at: 1,
    model,
    status: "completed",
    output: [item],
    usage: { input_tokens: 10, output_tokens: 10, total_tokens: 20 },
  };
  return new Response(
    [
      event("response.created", {
        type: "response.created",
        response: { ...response, output: [], status: "in_progress" },
      }),
      event("response.output_item.added", {
        type: "response.output_item.added",
        output_index: 0,
        item,
      }),
      event("response.output_item.done", {
        type: "response.output_item.done",
        output_index: 0,
        item,
      }),
      event("response.completed", { type: "response.completed", response }),
    ].join(""),
    { headers: { "content-type": "text/event-stream" } },
  );
}

function geminiResponse(name: string | undefined, complete: boolean, readyFile: string) {
  const part =
    !complete && name !== undefined
      ? { functionCall: { name, args: { toolSummary: "Read Titan information" } } }
      : complete
        ? { text: "TITAN_FIXTURE_COMPLETE" }
        : {
            functionCall: {
              name: "read_file",
              args: { Path: readyFile, toolSummary: "Read the local fixture readiness file" },
            },
          };
  return new Response(
    `data: ${JSON.stringify({ candidates: [{ content: { role: "model", parts: [part] }, finishReason: "STOP", index: 0 }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 10, totalTokenCount: 20 } })}\n\n`,
    { headers: { "content-type": "text/event-stream" } },
  );
}

function claudeResponse(
  name: string | undefined,
  complete: boolean,
  model: string,
  turn: number,
  targetTool: string,
) {
  const call = !complete && name !== undefined;
  const block = call
    ? { type: "tool_use", id: `tool_use_fixture_${turn}`, name, input: {} }
    : { type: "text", text: "" };
  const delta = call
    ? {
        type: "input_json_delta",
        partial_json:
          name === "ToolSearch"
            ? JSON.stringify({ query: `+titan ${targetTool}`, max_results: 2 })
            : "{}",
      }
    : { type: "text_delta", text: "TITAN_FIXTURE_COMPLETE" };
  return new Response(
    [
      event("message_start", {
        type: "message_start",
        message: {
          id: "msg_fixture",
          type: "message",
          role: "assistant",
          content: [],
          model,
          stop_reason: null,
          stop_sequence: null,
          usage: { input_tokens: 10, output_tokens: 1 },
        },
      }),
      event("content_block_start", { type: "content_block_start", index: 0, content_block: block }),
      event("content_block_delta", { type: "content_block_delta", index: 0, delta }),
      event("content_block_stop", { type: "content_block_stop", index: 0 }),
      event("message_delta", {
        type: "message_delta",
        delta: {
          stop_reason: call ? "tool_use" : "end_turn",
          stop_sequence: null,
        },
        usage: { output_tokens: 10 },
      }),
      event("message_stop", { type: "message_stop" }),
    ].join(""),
    { headers: { "content-type": "text/event-stream" } },
  );
}

function fixtureModel(readyFile: string, marker: string, targetTool: string) {
  const requests: string[][] = [];
  const paths: string[] = [];
  let calls = 0;
  let receivedEvidence = false;
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    maxRequestBodySize: 1048576,
    async fetch(request) {
      if (paths.length >= 16) return new Response("Fixture request limit", { status: 429 });
      const path = new URL(request.url).pathname;
      paths.push(path);
      const bytes = await readResponseBytes(new Response(request.body), 1048576);
      const text = new TextDecoder().decode(bytes);
      receivedEvidence ||= text.includes(marker);
      const body = ClientModelRequestSchema.parse(JSON.parse(text));
      const tools = (body.tools ?? []).flatMap(
        (tool) =>
          tool.tools?.map((entry) => `${tool.name}__${entry.name}`) ??
          tool.functionDeclarations?.map((declaration) => declaration.name) ?? [
            tool.name ?? tool.function?.name ?? "",
          ],
      );
      requests.push(tools);
      const name = tools.find((tool) =>
        new RegExp(`${targetTool.replace("_", "[._]")}$`).test(tool),
      );
      if (path.includes("messages")) {
        const selected = name ?? tools.find((tool) => tool === "ToolSearch");
        const response = claudeResponse(
          selected,
          calls > 0,
          body.model ?? "fixture",
          paths.length,
          targetTool,
        );
        if (name !== undefined) calls++;
        return response;
      }
      if (path.includes("responses"))
        return codexResponse(name, calls++ > 0, body.model ?? "fixture");
      if (path.includes("generateContent") || path.includes("streamGenerateContent")) {
        const response = geminiResponse(name, calls > 0, readyFile);
        if (name !== undefined) calls++;
        return response;
      }
      return Response.json({ error: "Unimplemented fixture protocol" }, { status: 400 });
    },
  });
  return { server, requests, paths, receivedEvidence: () => receivedEvidence };
}

function mcpObserver(target: URL) {
  const methods: string[] = [];
  const tools: string[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    maxRequestBodySize: 1048576,
    async fetch(request) {
      const bytes = await readResponseBytes(new Response(request.body), 1048576);
      if (methods.length >= 64) return new Response("Fixture request limit", { status: 429 });
      if (bytes.byteLength > 0) {
        const body = ClientMcpRequestSchema.parse(JSON.parse(new TextDecoder().decode(bytes)));
        methods.push(body.method);
        if (body.method === "tools/call" && body.params?.name !== undefined)
          tools.push(body.params.name);
      }
      const headers = new Headers(request.headers);
      headers.delete("host");
      return fetch(new URL("/mcp", target), {
        method: request.method,
        headers,
        body: bytes.byteLength === 0 ? null : Buffer.from(bytes),
        redirect: "error",
        signal: request.signal,
      });
    },
  });
  return { server, methods, tools };
}

export async function nativeClientToolJourney(
  client: McpClientName,
  target: URL,
  marker = "NATIVE_CLIENT_SKILL_FIXTURE",
  targetTool = "skills_list",
) {
  const home = await mkdtemp(join(tmpdir(), "titan-client-model-"));
  const readyFile = join(home, "mcp-fixture-ready.txt");
  await writeFile(readyFile, "This is an isolated MCP client fixture.");
  const model = fixtureModel(readyFile, marker, targetTool);
  const observed = mcpObserver(target);
  try {
    const setup = mcpClientSetup({ client, origin: observed.server.url.origin });
    const registration = await isolatedClientCommand(setup.registration, home);
    if (client === "antigravity")
      await writeFile(
        join(home, ".gemini/config/mcp_config.json"),
        JSON.stringify({
          mcpServers: {
            titan: { serverUrl: setup.url, tools: { [targetTool]: { eager: true } } },
          },
        }),
      );
    const prompt =
      targetTool === "about"
        ? "Ask Titan for its version, dashboard address, and health checks. Make no changes."
        : "Use Titan to list the available skills. Make no changes.";
    const commands = {
      codex: [
        "codex",
        "exec",
        "--skip-git-repo-check",
        "--sandbox",
        "read-only",
        "--json",
        "-m",
        "titan-fixture",
        "-c",
        'model_provider="fixture"',
        "-c",
        'model_providers.fixture.name="Local fixture"',
        "-c",
        `model_providers.fixture.base_url=${JSON.stringify(model.server.url.origin)}`,
        "-c",
        'model_providers.fixture.wire_api="responses"',
        prompt,
      ],
      antigravity: [
        "agy",
        "--log-file",
        join(home, "client.log"),
        "--print",
        prompt,
        "--output-format",
        "json",
        "--model",
        "Gemini 3.1 Pro (Low)",
        "--settings",
        JSON.stringify({
          modelProvider: "gemini",
          permissions: { allow: [`mcp(titan/${targetTool})`] },
        }),
        "--print-timeout",
        "25s",
      ],
      claude: [
        "claude",
        "--print",
        "--output-format",
        "json",
        "--model",
        "claude-sonnet-4-6",
        "--allowedTools",
        `mcp__titan__${targetTool}`,
        "--max-turns",
        "4",
        prompt,
      ],
    };
    if (client === "opencode" || client === "t3code")
      throw new Error("This model fixture does not test OpenCode or T3 Code work calls.");
    const result = await isolatedClientCommand(
      commands[client],
      home,
      30000,
      model.server.url.origin,
    );
    return {
      client,
      registration,
      result,
      requests: model.requests,
      paths: model.paths,
      methods: observed.methods,
      tools: observed.tools,
      receivedEvidence: model.receivedEvidence(),
    };
  } finally {
    await observed.server.stop(true);
    await model.server.stop(true);
    await rm(home, { recursive: true, force: true });
  }
}
