import { Component } from "@titan/constants";
import { dispatchComponent } from "../../packages/server/src/component-runner.ts";

export async function runComponentRunnerChecks() {
  const passedScript = await dispatchComponent(
    Component.script,
    "",
    "typescript",
    'console.log("ok")',
    "run",
    "{}",
    5000,
  );
  const failedScript = await dispatchComponent(
    Component.script,
    "",
    "typescript",
    'console.error("err"); process.exit(1)',
    "run",
    "{}",
    5000,
  );
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);
      if (url.pathname === "/fail") return new Response("bad gateway", { status: 502 });
      const body = await request.json();
      return Response.json(body);
    },
  });
  try {
    const mcpPlain = await dispatchComponent(
      Component.mcpHttp,
      `http://127.0.0.1:${server.port}/mcp`,
      "",
      "",
      "plain_tool",
      "not-valid-json",
      5000,
    );
    const badStatus = await dispatchComponent(
      Component.api,
      `http://127.0.0.1:${server.port}/fail`,
      "",
      "",
      "fail_route",
      "{}",
      5000,
    );
    const unreachable = await dispatchComponent(
      Component.api,
      "http://127.0.0.1:1/unreachable",
      "",
      "",
      "down",
      "{}",
      2000,
    );
    const unsupported = await dispatchComponent(
      Component.mcpStdio,
      "",
      "",
      "",
      "stdio",
      "{}",
      2000,
    );
    return { passedScript, failedScript, mcpPlain, badStatus, unreachable, unsupported };
  } finally {
    server.stop(true);
  }
}
