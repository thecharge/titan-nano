import { AdmissionSql, ErrorCode } from "@titan/constants";
import { AdmissionMessages } from "@titan/messages";
import {
  AdmissionRetryRowsSchema,
  AdmissionRowsSchema,
  type Database,
  type Identity,
} from "@titan/types";
import { queryBeforeDeadline } from "./deadline.ts";
import type { SettingsStore } from "./settings.ts";
import { CatalogError } from "./validation.ts";

export class RequestAdmission {
  constructor(
    private readonly database: Database,
    private readonly settings: SettingsStore,
  ) {}

  async consume(identity: Identity): Promise<void> {
    const values = await this.settings.effective(identity);
    const [window] = AdmissionRowsSchema.parse(
      await queryBeforeDeadline(
        this.database.unsafe(AdmissionSql.consume, [
          identity.workspaceId,
          identity.identityId,
          values.requestWindowMs,
          values.requestLimit,
        ]),
      ),
    );
    if (window) return;
    const [retry] = AdmissionRetryRowsSchema.parse(
      await queryBeforeDeadline(
        this.database.unsafe(AdmissionSql.retry, [
          identity.workspaceId,
          identity.identityId,
          values.requestWindowMs,
        ]),
      ),
    );
    throw new CatalogError(
      ErrorCode.rateLimited,
      AdmissionMessages.exhausted,
      retry.retryAfterSeconds,
    );
  }
}
