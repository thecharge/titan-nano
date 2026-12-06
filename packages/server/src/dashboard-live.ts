import {
  DashboardAccessibility,
  DashboardBrowser,
  DashboardInteraction,
  EventSettings,
  OperationName,
  PeopleOperations,
  PeopleSettings,
  RunField,
  RunLimits,
  RunOperations,
  ServerSettings,
} from "@titan/constants";
import { DashboardLiveMessages } from "@titan/messages";
import {
  CatalogEventSchema,
  PeopleEventsSchema,
  ReadEventsSchema,
  RunEventsSchema,
} from "@titan/types/client";

export function liveUpdates(): void {
  const status = document.querySelector<HTMLElement>(DashboardInteraction.liveSelector);
  if (!status) return;
  const stopped = new AbortController();
  const pause = document.querySelector<HTMLButtonElement>(DashboardAccessibility.pauseSelector);
  pause?.addEventListener(DashboardBrowser.clickEvent, () => {
    const paused = status.dataset.paused !== DashboardInteraction.true;
    status.dataset.paused = String(paused);
    pause.setAttribute(DashboardAccessibility.pressed, String(paused));
    status.textContent = paused ? DashboardLiveMessages.paused : DashboardLiveMessages.resumed;
  });
  document
    .querySelector(DashboardInteraction.liveReloadSelector)
    ?.addEventListener(DashboardBrowser.clickEvent, () => location.reload());
  window.addEventListener(DashboardInteraction.pageHide, () => stopped.abort(), { once: true });
  void reconnect(status, stopped.signal);
}

async function reconnect(status: HTMLElement, signal: AbortSignal): Promise<void> {
  let cursor: string = EventSettings.initialCursor;
  while (!signal.aborted) {
    await tryConnection(status, cursor, signal, (value) => {
      cursor = value;
    });
    if (signal.aborted) return;
    if (status.textContent === DashboardLiveMessages.denied) return;
    announce(status, DashboardLiveMessages.retrying);
    await new Promise<void>((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener(EventSettings.abort, finish);
        resolve();
      };
      const timer = setTimeout(finish, DashboardInteraction.retryMs);
      signal.addEventListener(EventSettings.abort, finish, { once: true });
      if (signal.aborted) finish();
    });
  }
}

async function tryConnection(
  status: HTMLElement,
  cursor: string,
  signal: AbortSignal,
  progress: (cursor: string) => void,
): Promise<void> {
  try {
    await connection(status, cursor, signal, progress);
  } catch {
    if (signal.aborted) return;
  }
}

async function connection(
  status: HTMLElement,
  after: string,
  signal: AbortSignal,
  progress: (cursor: string) => void,
): Promise<string> {
  const query = new URL(location.href).searchParams;
  const id = query.get(RunField.id);
  const run = query.get(RunField.view) === RunLimits.view && id !== null;
  const people = query.get(RunField.view) === PeopleSettings.view;
  const operation = people
    ? PeopleOperations.events
    : run
      ? RunOperations.events
      : OperationName.eventsRead;
  const response = await fetch(ServerSettings.apiPrefix + operation, {
    method: ServerSettings.post,
    headers: {
      [EventSettings.accept]: EventSettings.media,
      [EventSettings.contentType]: ServerSettings.json,
    },
    body: JSON.stringify(
      people
        ? PeopleEventsSchema.parse({ topic: PeopleSettings.topic, after })
        : run
          ? RunEventsSchema.parse({ id, after })
          : ReadEventsSchema.parse({ after }),
    ),
    signal: AbortSignal.any([signal, AbortSignal.timeout(DashboardInteraction.streamMs)]),
    redirect: DashboardInteraction.redirect,
  });
  if (response.status === ServerSettings.denied) {
    status.textContent = DashboardLiveMessages.denied;
    const pause = document.querySelector<HTMLButtonElement>(DashboardAccessibility.pauseSelector);
    if (pause) pause.disabled = true;
  }
  if (
    !response.ok ||
    response.headers.get(EventSettings.contentType) !== EventSettings.media ||
    !response.body
  )
    throw new Error(DashboardLiveMessages.retrying);
  announce(status, DashboardLiveMessages.connected);
  const reader = response.body.getReader();
  try {
    return await readConnection(reader, status, after, signal, progress);
  } finally {
    await reader.cancel().catch(() => undefined);
    reader.releaseLock();
  }
}

async function readConnection(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  status: HTMLElement,
  after: string,
  signal: AbortSignal,
  progress: (cursor: string) => void,
): Promise<string> {
  const decoder = new TextDecoder();
  let buffer: string = DashboardBrowser.empty;
  let cursor = after;
  while (!signal.aborted) {
    const chunk = await reader.read();
    if (chunk.done) return cursor;
    buffer += decoder.decode(chunk.value, { stream: true });
    const frames = buffer.split(DashboardInteraction.frameSeparator);
    buffer = frames.pop() ?? DashboardBrowser.empty;
    if (buffer.length > DashboardInteraction.maxFrame)
      throw new RangeError(DashboardLiveMessages.retrying);
    for (const frame of frames) {
      cursor = receive(frame, cursor, status);
      progress(cursor);
    }
  }
  return cursor;
}

function receive(frame: string, cursor: string, status: HTMLElement): string {
  if (frame.length > DashboardInteraction.maxFrame)
    throw new RangeError(DashboardLiveMessages.retrying);
  const data = frame
    .split(DashboardInteraction.newline)
    .find((line) => line.startsWith(DashboardInteraction.dataPrefix));
  if (!data) return cursor;
  const event = CatalogEventSchema.parse(
    JSON.parse(data.slice(DashboardInteraction.dataPrefix.length)),
  );
  status.dataset.cursor = event.sequence;
  status.dataset.entryId = event.entryId;
  if (status.dataset.paused === DashboardInteraction.true) return event.sequence;
  announce(status, DashboardLiveMessages.updated);
  const time = document.querySelector<HTMLTimeElement>(DashboardInteraction.liveTimeSelector);
  if (time) {
    time.dateTime = new Date().toISOString();
    time.textContent = new Date().toLocaleTimeString();
  }
  return event.sequence;
}

function announce(status: HTMLElement, message: string): void {
  if (status.dataset.paused === DashboardInteraction.true || status.textContent === message) return;
  status.textContent = message;
}
