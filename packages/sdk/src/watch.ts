import { ErrorCode, EventSettings, RunField, ServerSettings } from "@titan/constants";
import {
  type CatalogEvent,
  type EventStreamInput,
  ReadEventsSchema,
  RunEventsSchema,
  type SdkConfiguration,
} from "@titan/types/client";
import { TitanClientError } from "./error.ts";
import { retryableNetwork, retryDelay, retryWait } from "./request.ts";

export async function* watchEvents(
  open: (input: EventStreamInput, signal: AbortSignal) => AsyncGenerator<CatalogEvent, void>,
  configuration: SdkConfiguration,
  input: EventStreamInput,
  signal?: AbortSignal,
): AsyncGenerator<CatalogEvent, void> {
  const parameters =
    RunField.id in input ? RunEventsSchema.parse(input) : ReadEventsSchema.parse(input);
  const stopped = new AbortController();
  const deadline = setTimeout(() => stopped.abort(), configuration.timeoutMs);
  const active = signal ? AbortSignal.any([signal, stopped.signal]) : stopped.signal;
  try {
    yield* reconnectEvents(open, configuration, parameters, active);
  } finally {
    clearTimeout(deadline);
    stopped.abort();
  }
}

async function* reconnectEvents(
  open: (input: EventStreamInput, signal: AbortSignal) => AsyncGenerator<CatalogEvent, void>,
  configuration: SdkConfiguration,
  parameters: EventStreamInput,
  active: AbortSignal,
): AsyncGenerator<CatalogEvent, void> {
  let after = parameters.after ?? EventSettings.initialCursor;
  for (let attempt = 1; attempt <= configuration.maxAttempts; attempt++) {
    active.throwIfAborted();
    const source = guardedEvents(open, { ...parameters, after }, active);
    for await (const event of freshEvents(source, after)) {
      active.throwIfAborted();
      after = event.sequence;
      yield event;
    }
    if (attempt === configuration.maxAttempts)
      throw new TitanClientError(ErrorCode.unavailable, ServerSettings.unavailable);
    await retryDelay(retryWait(undefined, attempt, configuration.retryDelayMs) ?? 0, active);
  }
}

async function* guardedEvents(
  open: (input: EventStreamInput, signal: AbortSignal) => AsyncGenerator<CatalogEvent, void>,
  input: EventStreamInput,
  active: AbortSignal,
): AsyncGenerator<CatalogEvent, void> {
  try {
    yield* open(input, active);
  } catch (error) {
    if (active.aborted || !recoverable(error)) throw error;
  }
}

async function* freshEvents(source: AsyncGenerator<CatalogEvent, void>, after: string) {
  let cursor = BigInt(after);
  for await (const event of source) {
    if (BigInt(event.sequence) <= cursor) continue;
    cursor = BigInt(event.sequence);
    yield event;
  }
}

function recoverable(error: unknown): boolean {
  if (error instanceof TitanClientError) return error.code === ErrorCode.unavailable;
  return retryableNetwork(error);
}
