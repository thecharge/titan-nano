import { DeliverySettings } from "@titan/constants";
import { ServerMessages } from "@titan/messages";

export async function readServerReady(source: ReadableStream<Uint8Array>): Promise<string> {
  const reader = source.getReader();
  try {
    return await collectReadiness(reader);
  } finally {
    reader.releaseLock();
  }
}

async function collectReadiness(reader: ReadableStreamDefaultReader<Uint8Array>): Promise<string> {
  const bytes = Buffer.alloc(DeliverySettings.readinessBytes);
  const marker = Buffer.from(ServerMessages.ready);
  let size = 0;
  while (true) {
    const next = await reader.read();
    if (next.done) throw new Error("The server closed its output before readiness.");
    if (next.value.byteLength > bytes.length - size)
      throw new RangeError("The server readiness output exceeded its limit.");
    const searchFrom = Math.max(0, size - marker.length + 1);
    bytes.set(next.value, size);
    size += next.value.byteLength;
    if (bytes.subarray(searchFrom, size).includes(marker))
      return bytes.subarray(0, size).toString();
  }
}

export function readinessStream(chunks: readonly string[], open = false) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(Buffer.from(chunk));
      if (!open) controller.close();
    },
  });
}

export async function splitReadiness(split: number) {
  const source = readinessStream(
    ["Starting\n", ServerMessages.ready.slice(0, split), ServerMessages.ready.slice(split)],
    true,
  );
  try {
    const output = await readServerReady(source);
    return { output, locked: source.locked };
  } finally {
    await source.cancel();
  }
}
