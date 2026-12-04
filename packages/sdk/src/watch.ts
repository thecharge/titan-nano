import { ErrorCode, RunField, ServerSettings } from "@titan/constants";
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
  let after = parameters.after;
  const stopped = new AbortController();
  const deadline = setTimeout(() => stopped.abort(), configuration.timeoutMs);
  const active = signal ? AbortSignal.any([signal, stopped.signal]) : stopped.signal;
  try {
    for (let attempt = 1; attempt <= configuration.maxAttempts; attempt++) {
      active.throwIfAborted();
      try {
        const source = open({ ...parameters, after }, active);
        for await (const event of freshEvents(source, after)) {
          active.throwIfAborted();
          after = event.sequence;
          yield event;
        }
      } catch (error) {
        if (active.aborted || !recoverable(error)) throw error;
      }
      if (attempt === configuration.maxAttempts)
        throw new TitanClientError(ErrorCode.unavailable, ServerSettings.unavailable);
      await retryDelay(retryWait(undefined, attempt, configuration.retryDelayMs) ?? 0, active);
    }
  } finally {
    clearTimeout(deadline);
    stopped.abort();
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
