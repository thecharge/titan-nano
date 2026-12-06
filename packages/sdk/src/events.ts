import { ErrorCode, SdkSettings, ServerSettings, Text } from "@titan/constants";
import { type CatalogEvent, CatalogEventSchema } from "@titan/types/client";
import { TitanClientError } from "./error.ts";

export async function* readEventStream(
  response: Response,
  controller: AbortController,
): AsyncGenerator<CatalogEvent, void> {
  const reader = response.body?.getReader();
  if (reader === undefined) throw new TitanClientError(ErrorCode.invalidResponse, response.status);
  try {
    yield* streamEvents(reader, response.status);
  } finally {
    controller.abort();
    reader.releaseLock();
  }
}

async function* streamEvents(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  status: number,
): AsyncGenerator<CatalogEvent, void> {
  const decoder = new TextDecoder(undefined, { fatal: true });
  let buffer: string = Text.empty;
  let carriageReturn = false;
  let next = await reader.read();
  while (!next.done) {
    if (next.value.byteLength > SdkSettings.maximumResponseBytes)
      throw new TitanClientError(ErrorCode.invalidResponse, status);
    const text = decoder.decode(next.value, { stream: true });
    const decoded =
      carriageReturn && text.startsWith(SdkSettings.lineSeparator) ? text.slice(1) : text;
    if (text.length) carriageReturn = text.endsWith(SdkSettings.carriageReturn);
    buffer += decoded.replace(SdkSettings.lineEndings, SdkSettings.lineSeparator);
    const frames = buffer.split(SdkSettings.frameSeparator);
    buffer = frames.pop() ?? Text.empty;
    yield* checkedFrames(frames, status);
    if (buffer.length > SdkSettings.maximumResponseBytes)
      throw new TitanClientError(ErrorCode.invalidResponse, status);
    next = await reader.read();
  }
  buffer += decoder.decode();
  if (buffer !== Text.empty) throw new TitanClientError(ErrorCode.invalidResponse, status);
}

function* checkedFrames(frames: readonly string[], status: number): Generator<CatalogEvent> {
  for (const frame of frames) {
    const event = parseFrame(frame, status);
    if (event !== null) yield event;
  }
}

function parseFrame(frame: string, status: number): CatalogEvent | null {
  if (frame.length > SdkSettings.maximumResponseBytes)
    throw new TitanClientError(ErrorCode.invalidResponse, status);
  const lines = frame
    .split(SdkSettings.lineSeparator)
    .filter((line) => !line.startsWith(SdkSettings.commentPrefix));
  if (lines.every((line) => line === Text.empty)) return null;
  const data = lines.filter((line) => line.startsWith(SdkSettings.dataPrefix));
  const id = lines.filter((line) => line.startsWith(SdkSettings.idPrefix));
  if (lines.includes(SdkSettings.errorEvent))
    throw new TitanClientError(ErrorCode.unavailable, status);
  if (data.length !== 1 || id.length !== 1)
    throw new TitanClientError(ErrorCode.invalidResponse, status);
  const event = CatalogEventSchema.parse(
    JSON.parse((data[0] ?? Text.empty).slice(SdkSettings.dataPrefix.length)),
  );
  if (event.sequence !== (id[0] ?? Text.empty).slice(SdkSettings.idPrefix.length))
    throw new TitanClientError(ErrorCode.invalidResponse, ServerSettings.failure);
  return event;
}
