import { ApiContract, EventSettings, SdkSettings } from "@titan/constants";
import type { SdkConfiguration } from "@titan/types/client";

export async function sdkRequest(
  url: URL,
  init: RequestInit,
  configuration: SdkConfiguration,
  signal: AbortSignal,
  repeatable: boolean,
): Promise<Response> {
  const attempts = repeatable ? configuration.maxAttempts : 1;
  for (let attempt = 1; ; attempt++) {
    signal.throwIfAborted();
    const response = await requestAttempt(url, init, signal, attempt >= attempts);
    if (response && completedAttempt(response, configuration, attempt >= attempts)) return response;
    const wait = retryWait(response, attempt, configuration.retryDelayMs);
    if (wait === null && response) return response;
    await response?.body?.cancel();
    await retryDelay(wait ?? configuration.retryDelayMs, signal);
  }
}

function completedAttempt(
  response: Response,
  configuration: SdkConfiguration,
  last: boolean,
): boolean {
  const version = response.headers.get(ApiContract.header);
  return (
    (version !== null && version !== configuration.apiVersion) ||
    last ||
    !SdkSettings.retryStatuses.has(response.status)
  );
}

async function requestAttempt(
  url: URL,
  init: RequestInit,
  signal: AbortSignal,
  last: boolean,
): Promise<Response | undefined> {
  try {
    return await fetch(url, { ...init, signal });
  } catch (error) {
    if (signal.aborted || last || !retryableNetwork(error)) throw error;
    return undefined;
  }
}

export function retryWait(
  response: Response | undefined,
  attempt: number,
  fallback: number,
): number | null {
  const header = response?.headers.get(SdkSettings.retryAfter);
  let wait = fallback * 2 ** (attempt - 1) * (1 + Math.random());
  if (header !== null && header !== undefined) {
    const parsed = SdkSettings.secondsPattern.test(header)
      ? Number(header) * 1000
      : Date.parse(header) - Date.now();
    if (parsed > SdkSettings.maximumRetryDelayMs) return null;
    if (Number.isFinite(parsed)) wait = Math.max(0, parsed);
  }
  return Math.min(SdkSettings.maximumRetryDelayMs, wait);
}

export function retryDelay(milliseconds: number, signal: AbortSignal): Promise<void> {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const finish = () => {
      clearTimeout(timer);
      signal.removeEventListener(EventSettings.abort, cancel);
      resolve();
    };
    const cancel = () => {
      clearTimeout(timer);
      signal.removeEventListener(EventSettings.abort, cancel);
      reject(signal.reason);
    };
    const timer = setTimeout(finish, milliseconds);
    signal.addEventListener(EventSettings.abort, cancel, { once: true });
    if (signal.aborted) cancel();
  });
}

export function retryableNetwork(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const cause = error.cause instanceof Error ? error.cause : error;
  if (SdkSettings.errorCodeField in cause && typeof cause.code === SdkSettings.stringType)
    return SdkSettings.retryNetworkCodes.has(String(cause.code));
  return error instanceof TypeError;
}
