import { setTimeout as delay } from "node:timers/promises";
import { ErrorCode, EventSettings, ServerSettings, SettingsControl } from "@titan/constants";
import { eventFrame } from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  EventCursorSchema,
  EventResultSchema,
  type Identity,
  type OperationDefinition,
  type SettingsValues,
} from "@titan/types";
import { invoke } from "./registry.ts";

export class EventStreams {
  private active = 0;
  constructor(private readonly settings: (identity: Identity) => Promise<SettingsValues>) {}

  private async wait(
    signal: AbortSignal,
    identity: Identity,
    check: () => Promise<void>,
  ): Promise<void> {
    const started = performance.now();
    while (!signal.aborted) {
      await check();
      const remaining = (await this.settings(identity)).eventPollMs - (performance.now() - started);
      if (remaining <= 0) return;
      await delay(Math.min(remaining, SettingsControl.refreshMs), undefined, { signal });
    }
    signal.throwIfAborted();
  }

  async open(
    request: Request,
    operation: OperationDefinition,
    identity: Identity,
    telemetry: Telemetry,
    input: unknown,
    check: () => Promise<void>,
  ): Promise<Response> {
    const cursor = request.headers.get(EventSettings.lastEventId);
    const requestInput = streamInput(input, cursor);
    await invoke(operation, identity, requestInput, telemetry);
    const parameters = operation.input.parse(requestInput);
    const settings = await this.settings(identity);
    if (this.active >= settings.eventMaxStreams)
      return Response.json(
        { error: ErrorCode.unavailable },
        { status: ServerSettings.unavailable },
      );
    this.active++;
    const stopped = new AbortController();
    const signal = AbortSignal.any([
      request.signal,
      stopped.signal,
      AbortSignal.timeout(EventSettings.lifetimeMs),
    ]);
    const encoder = new TextEncoder();
    const wait = () => this.wait(signal, identity, check);
    let after = EventCursorSchema.parse(parameters.after);
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      this.active--;
      stopped.abort();
    };
    const finish = (controller: ReadableStreamDefaultController<Uint8Array>) => {
      if (released) return;
      controller.close();
      release();
    };
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        signal.addEventListener(EventSettings.abort, () => finish(controller), { once: true });
        if (signal.aborted) finish(controller);
      },
      async pull(controller) {
        if (released) return;
        try {
          await check();
          const result = EventResultSchema.parse(
            await invoke(operation, identity, { ...parameters, after }, telemetry),
          ).result;
          if (released) return;
          after = result.cursor;
          const frame = result.events.length
            ? result.events
                .map((event) => eventFrame(event.sequence, JSON.stringify(event)))
                .join(ServerSettings.empty)
            : EventSettings.heartbeat;
          controller.enqueue(encoder.encode(frame));
          if (!result.events.length) await wait();
        } catch {
          if (released) return;
          if (!signal.aborted) controller.enqueue(encoder.encode(EventSettings.failed));
          finish(controller);
        }
      },
      cancel() {
        release();
      },
    });
    return new Response(body, {
      headers: {
        [EventSettings.contentType]: EventSettings.media,
        [EventSettings.cacheControl]: EventSettings.noStore,
      },
    });
  }
}

function streamInput(input: unknown, cursor: string | null): unknown {
  if (
    cursor === null ||
    input === null ||
    typeof input !== EventSettings.objectType ||
    Array.isArray(input)
  )
    return input;
  return { ...input, after: cursor };
}
