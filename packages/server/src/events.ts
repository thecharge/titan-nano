import { setTimeout as delay } from "node:timers/promises";
import {
  ErrorCode,
  EventSettings,
  RunOperations,
  ServerSettings,
  SettingsControl,
} from "@titan/constants";
import { eventFrame } from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  EventCursorSchema,
  EventResultSchema,
  type Identity,
  type OperationDefinition,
  ReadEventsSchema,
  RunEventsSchema,
  type SettingsValues,
} from "@titan/types";
import { invoke } from "./registry.ts";

export class EventStreams {
  private active = 0;
  constructor(private readonly settings: () => Promise<SettingsValues>) {}

  private async wait(signal: AbortSignal): Promise<void> {
    const started = performance.now();
    while (!signal.aborted) {
      const remaining = (await this.settings()).eventPollMs - (performance.now() - started);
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
  ): Promise<Response> {
    await operation.authorize(identity);
    const parsed =
      operation.name === RunOperations.events
        ? RunEventsSchema.parse(input)
        : ReadEventsSchema.parse(input);
    const cursor = request.headers.get(EventSettings.lastEventId);
    const parameters = operation.input.parse({ ...parsed, after: cursor ?? parsed.after });
    await invoke(operation, identity, parameters, telemetry);
    const settings = await this.settings();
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
    const wait = () => this.wait(signal);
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
