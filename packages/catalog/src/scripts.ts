import { createHash } from "node:crypto";
import {
  CatalogKind,
  CatalogSql,
  ErrorCode,
  ScriptExecutionLimits,
  ScriptExecutionOperations,
  ScriptExecutionSql,
  ScriptExecutionStatus,
  ScriptLanguage,
  Text,
} from "@titan/constants";
import { CatalogMessages, ScriptExecutionMessages } from "@titan/messages";
import {
  type CatalogRecord,
  type Database,
  type Identity,
  RequestIdentitySchema,
  ScriptExecuteInputSchema,
  type ScriptExecutionRecord,
  ScriptExecutionRecordSchema,
  ScriptExecutionReplayRowsSchema,
  ScriptExecutionRowsSchema,
  ScriptHistoryInputSchema,
  type ScriptRunner,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class ScriptExecutionStore {
  constructor(private readonly database: Database) {}

  async execute(
    caller: Identity,
    input: unknown,
    loadRecord: (caller: Identity, id: string, revision: number) => Promise<CatalogRecord>,
    runner: ScriptRunner,
  ): Promise<ScriptExecutionRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ScriptExecuteInputSchema.parse(input);
    const previous = await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      return replay(
        transaction,
        identity,
        ScriptExecutionOperations.execute,
        request.requestKey,
        request,
      );
    });
    if (previous !== null) return ScriptExecutionRecordSchema.parse(previous);
    const catalogItem = await loadRecord(identity, request.scriptId, request.revision);
    if (catalogItem.content.kind !== CatalogKind.script)
      throw new CatalogError(ErrorCode.invalid, ScriptExecutionMessages.notScript);
    const normalized = catalogItem.content.language.trim().toLowerCase();
    const outcome =
      normalized === ScriptLanguage.sql
        ? await runReadOnlySql(this.database, catalogItem.content.code)
        : await runner(normalized, catalogItem.content.code, request.stdinText, request.timeoutMs);
    const inputSha256 = createHash(Text.sha256).update(request.stdinText).digest(Text.hex);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const rechecked = await replay(
        transaction,
        identity,
        ScriptExecutionOperations.execute,
        request.requestKey,
        request,
      );
      if (rechecked !== null) return ScriptExecutionRecordSchema.parse(rechecked);
      const record = ScriptExecutionRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        actorId: identity.identityId,
        scriptId: catalogItem.id,
        scriptRevision: catalogItem.revision,
        language: normalized,
        status: outcome.status,
        exitCode: outcome.exitCode,
        stdout: outcome.stdout,
        stderr: outcome.stderr,
        inputSha256,
        outputSha256: outcome.outputSha256,
        durationMs: outcome.durationMs,
        time: Date.now(),
      });
      await transaction.unsafe(ScriptExecutionSql.create, [
        identity.workspaceId,
        record.id,
        record.scriptId,
        record.scriptRevision,
        identity.identityId,
        record.status,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        ScriptExecutionOperations.execute,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async history(caller: Identity, input: unknown): Promise<ScriptExecutionRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ScriptHistoryInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return ScriptExecutionRowsSchema.parse(
        await transaction.unsafe(ScriptExecutionSql.list, [
          identity.workspaceId,
          identity.identityId,
          request.scriptId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }
}

async function runReadOnlySql(database: Database, code: string) {
  const started = Date.now();
  const trimmed = code.trim();
  if (
    !ScriptExecutionLimits.sqlSelectPattern.test(trimmed) ||
    ScriptExecutionLimits.sqlWritePattern.test(trimmed)
  ) {
    return {
      status: ScriptExecutionStatus.failed,
      exitCode: 1,
      stdout: Text.empty,
      stderr: ScriptExecutionMessages.sqlReadOnlyRequired,
      outputSha256: sha256(Text.empty),
      durationMs: Math.max(0, Date.now() - started),
    };
  }
  try {
    const rows = await database.begin(async (transaction) => {
      await transaction.unsafe(ScriptExecutionLimits.readOnlyTx);
      return transaction.unsafe(trimmed);
    });
    const stdout = JSON.stringify(rows).slice(0, ScriptExecutionLimits.maxOutputBytes);
    return {
      status: ScriptExecutionStatus.completed,
      exitCode: 0,
      stdout,
      stderr: Text.empty,
      outputSha256: sha256(stdout),
      durationMs: Math.max(0, Date.now() - started),
    };
  } catch (error) {
    const stderr = (error instanceof Error ? error.message : String(error)).slice(
      0,
      ScriptExecutionLimits.maxOutputBytes,
    );
    return {
      status: ScriptExecutionStatus.failed,
      exitCode: 1,
      stdout: Text.empty,
      stderr,
      outputSha256: sha256(Text.empty),
      durationMs: Math.max(0, Date.now() - started),
    };
  }
}

function sha256(value: string): string {
  return createHash(Text.sha256).update(value).digest(Text.hex);
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<unknown> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [
      ScriptExecutionLimits.view,
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ].join(Text.colon),
  ]);
  const previous = ScriptExecutionReplayRowsSchema.parse(
    await transaction.unsafe(ScriptExecutionSql.replay, [
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ]),
  )[0];
  if (!previous) return null;
  if (previous.digest !== digest(request))
    throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
  return previous.response;
}

async function saveRequest(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
  response: unknown,
): Promise<void> {
  await transaction.unsafe(ScriptExecutionSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
