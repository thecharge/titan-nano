import { ArtifactStorageCode } from "@titan/constants";
import type { ArtifactBytePlan } from "@titan/types";
import { ArtifactStorageError, checkTransfer } from "./errors.ts";

export async function withArtifactTransfer<T>(
  plan: ArtifactBytePlan,
  signal: AbortSignal,
  work: (active: AbortSignal, deadline: number) => Promise<T>,
): Promise<T> {
  const deadline = performance.now() + plan.timeoutMs;
  checkTransfer(signal, deadline);
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(ArtifactStorageCode.Deadline), plan.timeoutMs);
  const active = AbortSignal.any([signal, timeout.signal]);
  try {
    return await work(active, deadline);
  } catch (error) {
    checkTransfer(active, deadline);
    if (error instanceof ArtifactStorageError) throw error;
    throw new ArtifactStorageError(ArtifactStorageCode.Io);
  } finally {
    clearTimeout(timer);
  }
}
