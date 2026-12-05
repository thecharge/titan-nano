import { ParallelWork } from "@titan/constants";
import { ParallelMessages } from "@titan/messages";

export async function mapCapped<T, R>(
  values: readonly T[],
  concurrency: number,
  action: (value: T, index: number) => Promise<R>,
): Promise<R[]> {
  if (
    !Number.isSafeInteger(concurrency) ||
    concurrency < 1 ||
    concurrency > ParallelWork.maximumConcurrency ||
    values.length > ParallelWork.maximumItems
  )
    throw new RangeError(ParallelMessages.limit);
  const items = values.slice();
  const entries = items.entries();
  const results: R[] = [];
  let failed = false;
  let failure: unknown;
  async function work(): Promise<void> {
    while (!failed) {
      const next = entries.next();
      if (next.done) return;
      const [index, value] = next.value;
      results[index] = await action(value, index);
    }
  }
  function recover(error: unknown): void {
    if (!failed) failure = error;
    failed = true;
  }
  const workers: Promise<void>[] = [];
  for (let index = 0; index < Math.min(concurrency, items.length); index++)
    workers.push(work().catch(recover));
  for (const worker of workers) await worker;
  if (failed) throw failure;
  return results;
}
