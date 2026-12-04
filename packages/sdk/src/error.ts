import { SdkMessages } from "@titan/messages";
import type { ApiErrorCode } from "@titan/types/client";

export class TitanClientError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    readonly status: number,
  ) {
    super(SdkMessages.failed);
  }
}
