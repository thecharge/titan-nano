import { mapCapped } from "@titan/streams";

export async function changedParallelInput(mode: string) {
  const values = [0, 1, 2];
  const firstStarted = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const started: number[] = [];
  const pending = mapCapped(values, 1, async (value) => {
    started.push(value);
    firstStarted.resolve();
    await release.promise;
    return value;
  });
  await firstStarted.promise;
  if (mode === "append") values.push(3, 4);
  else values.splice(1, 2, 99);
  release.resolve();
  return { results: await pending, started };
}

export async function cappedOrder(concurrency: number) {
  const values = [0, 1, 2, 3, 4, 5];
  const starts = values.map(() => Promise.withResolvers<void>());
  const releases = values.map(() => Promise.withResolvers<void>());
  const finishes = values.map(() => Promise.withResolvers<void>());
  const started: number[] = [];
  const finished: number[] = [];
  let active = 0;
  let peak = 0;
  const pending = mapCapped(values, concurrency, async (value, index) => {
    active++;
    peak = Math.max(peak, active);
    started.push(index);
    starts[index]?.resolve();
    await releases[index]?.promise;
    active--;
    finished.push(index);
    finishes[index]?.resolve();
    return value * 2;
  });
  await starts[concurrency - 1]?.promise;
  const initial = [...started];
  for (let index = concurrency - 1; index >= 0; index--) {
    releases[index]?.resolve();
    await finishes[index]?.promise;
  }
  for (let index = concurrency; index < values.length; index++) {
    await starts[index]?.promise;
    releases[index]?.resolve();
    await finishes[index]?.promise;
  }
  return { initial, peak, finished, results: await pending, active };
}

export async function cappedFailure(failure: unknown, secondFailure: boolean) {
  const bothStarted = Promise.withResolvers<void>();
  const rejectFirst = Promise.withResolvers<void>();
  const releaseSecond = Promise.withResolvers<void>();
  const started: number[] = [];
  const finished: number[] = [];
  let settled = false;
  const pending = mapCapped([0, 1, 2, 3], 2, async (value) => {
    started.push(value);
    if (value === 0) {
      await rejectFirst.promise;
      throw failure;
    }
    bothStarted.resolve();
    await releaseSecond.promise;
    finished.push(value);
    if (secondFailure) throw new Error("Second work failure.");
    return value;
  }).then(
    () => {
      settled = true;
      return { rejected: false, error: undefined };
    },
    (error: unknown) => {
      settled = true;
      return { rejected: true, error };
    },
  );
  await bothStarted.promise;
  rejectFirst.resolve();
  await Bun.sleep(0);
  const early = { settled, started: [...started], finished: [...finished] };
  releaseSecond.resolve();
  return { early, finished, result: await pending };
}

export async function refusedParallelWork(count: number, concurrency: number) {
  let calls = 0;
  const result = mapCapped(
    Array.from({ length: count }, (_, index) => index),
    concurrency,
    async () => {
      calls++;
      return true;
    },
  );
  try {
    await result;
    return { refused: false, calls };
  } catch (error) {
    return { refused: error instanceof RangeError, calls };
  }
}
