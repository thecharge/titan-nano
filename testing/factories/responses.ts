export function failedResponse(message: string) {
  return new Response(
    new ReadableStream<Uint8Array>({
      start(controller) {
        controller.error(new Error(message));
      },
    }),
  );
}

export function abortedResponseFixture(
  message: string,
  initiallyAborted: boolean,
  failCancellation = false,
) {
  const controller = new AbortController();
  let cancelled = false;
  const response = new Response(
    new ReadableStream<Uint8Array>({
      cancel() {
        cancelled = true;
        if (failCancellation) throw new Error(message);
      },
    }),
  );
  if (initiallyAborted) controller.abort(new Error(message));
  else queueMicrotask(() => controller.abort(new Error(message)));
  return { response, signal: controller.signal, cancelled: () => cancelled };
}
