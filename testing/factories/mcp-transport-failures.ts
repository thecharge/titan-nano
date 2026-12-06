import { spyOn } from "bun:test";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { serverFixture } from "./server.ts";

export async function transportFailure(mode: string) {
  const fixture = await serverFixture();
  let closed = 0;
  let cancelled = false;
  const controller = new AbortController();
  const originalClose = McpServer.prototype.close;
  const close = spyOn(McpServer.prototype, "close").mockImplementation(async function (
    this: McpServer,
  ) {
    closed++;
    await originalClose.call(this);
  });
  const handle = spyOn(
    WebStandardStreamableHTTPServerTransport.prototype,
    "handleRequest",
  ).mockImplementation(async () => {
    if (mode === "throw") throw new Error("Synthetic transport failure");
    if (mode === "empty") return new Response(null, { status: 204 });
    return new Response(
      new ReadableStream<Uint8Array>({
        start(controller) {
          if (mode === "read") controller.error(new Error("Synthetic reader failure"));
          else controller.enqueue(new TextEncoder().encode("data: ready\n\n"));
        },
        cancel() {
          cancelled = true;
          if (mode === "cancel-error") throw new Error("Synthetic transport cancellation failure");
        },
      }),
      { headers: { "content-type": "text/event-stream" } },
    );
  });
  try {
    const { status, bodyFailure } = await requestFailureResponse(fixture, mode, controller);
    const deadline = Date.now() + 1000;
    while (closed === 0 && Date.now() < deadline) await Bun.sleep(10);
    return { status, closed, cancelled, bodyFailure };
  } finally {
    handle.mockRestore();
    close.mockRestore();
    await fixture.close();
  }
}

async function requestFailureResponse(
  fixture: Awaited<ReturnType<typeof serverFixture>>,
  mode: string,
  controller: AbortController,
) {
  let status = 0;
  let bodyFailure = "";
  try {
    const input = new Request(new URL("/mcp", fixture.server.url), {
      method: "POST",
      body: "{}",
      headers: { "content-type": "application/json" },
      signal: controller.signal,
    });
    const response =
      mode === "direct-cancel" || mode === "read"
        ? await fixture.server.fetch(input)
        : await fetch(input);
    status = response.status;
    if (mode === "cancel" || mode === "cancel-error" || mode === "direct-cancel") {
      await cancelFailureResponse(response, mode, controller);
    } else await response.arrayBuffer();
  } catch (error) {
    bodyFailure = error instanceof Error ? error.message : String(error);
    if (status === 0) throw error;
  }
  return { status, bodyFailure };
}

async function cancelFailureResponse(
  response: Response,
  mode: string,
  controller: AbortController,
): Promise<void> {
  if (mode === "cancel" || mode === "cancel-error") controller.abort();
  await response.body?.cancel();
}
