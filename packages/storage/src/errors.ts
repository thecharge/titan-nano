import { ArtifactStorageCode, ArtifactStorageSettings } from "@titan/constants";
import { ArtifactStorageMessages } from "@titan/messages";

export class ArtifactStorageError extends Error {
  constructor(readonly code: ArtifactStorageCode) {
    super(ArtifactStorageMessages[code]);
    this.name = ArtifactStorageSettings.errorName;
  }
}

export function checkTransfer(signal: AbortSignal, deadline: number): void {
  if (signal.reason === ArtifactStorageCode.Deadline || performance.now() >= deadline)
    throw new ArtifactStorageError(ArtifactStorageCode.Deadline);
  if (signal.aborted) throw new ArtifactStorageError(ArtifactStorageCode.Cancelled);
}
