export function cancellationFailure() {
  return Object.assign(new Promise<never>(() => undefined), {
    cancel() {
      throw new Error("Synthetic cancellation failure");
    },
  });
}
