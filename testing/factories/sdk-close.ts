import { spyOn } from "bun:test";
import { SdkSettings } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { wireFrame } from "./sdk-wire.ts";

export async function sdkStreamChunks(mode: string) {
  const maximum = SdkSettings.maximumResponseBytes;
  const chunks =
    mode === "large-chunk"
      ? ["x".repeat(maximum + 1)]
      : mode === "large-buffer"
        ? ["x".repeat(maximum), "x"]
        : mode === "large-frame"
          ? ["x".repeat(maximum), "x\n\n"]
          : mode === "partial"
            ? ["id: 1\ndata: {}"]
            : mode === "wrong-id"
              ? [wireFrame("\n").replace("id: 1", "id: 2")]
              : mode === "heartbeat"
                ? [": ready\n\n"]
                : [];
  let index = 0;
  const response = new Response(
    mode === "missing-body"
      ? null
      : new ReadableStream<Uint8Array>({
          pull(controller) {
            const chunk = chunks[index++];
            if (chunk === undefined) controller.close();
            else controller.enqueue(new TextEncoder().encode(chunk));
          },
        }),
    { headers: { "content-type": "text/event-stream" } },
  );
  const fetch = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(async () => response, { preconnect: globalThis.fetch.preconnect }),
  );
  const stream = new TitanClient({ origin: "http://127.0.0.1:7733" }).events();
  try {
    return await stream.next();
  } finally {
    await stream.return();
    fetch.mockRestore();
  }
}

export async function sdkClose(mode: string) {
  let signal: AbortSignal | undefined;
  let cancelled = false;
  let response: Response | undefined;
  const fetch = spyOn(globalThis, "fetch").mockImplementation(
    Object.assign(
      async (
        _input: Parameters<typeof globalThis.fetch>[0],
        init?: Parameters<typeof globalThis.fetch>[1],
      ) => {
        signal = init?.signal ?? undefined;
        response = new Response(
          new ReadableStream<Uint8Array>({
            start(controller) {
              controller.enqueue(new TextEncoder().encode(wireFrame("\n")));
            },
            async cancel() {
              cancelled = true;
              if (signal?.aborted) return;
              await new Promise<void>((resolve) =>
                signal?.addEventListener("abort", () => resolve(), { once: true }),
              );
            },
          }),
          { headers: { "content-type": "text/event-stream", "x-titan-api-version": "1" } },
        );
        return response;
      },
      { preconnect: globalThis.fetch.preconnect },
    ),
  );
  const client = new TitanClient({ origin: "http://127.0.0.1:7733", timeoutMs: 2000 });
  const stream = mode === "watch" ? client.watchEvents() : client.events();
  try {
    const first = await stream.next();
    const started = performance.now();
    await stream.return();
    return {
      event: first.value?.sequence,
      aborted: signal?.aborted,
      elapsed: performance.now() - started,
      cancelled,
      locked: response?.body?.locked,
    };
  } finally {
    await stream.return();
    fetch.mockRestore();
  }
}
