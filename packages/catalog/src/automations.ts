import {
  AutomationLimits,
  AutomationOperations,
  AutomationRunState,
  AutomationSql,
  CatalogSql,
  EmulationMode,
  ErrorCode,
  MissedRunPolicy,
  Text,
} from "@titan/constants";
import { AutomationMessages, CatalogMessages } from "@titan/messages";
import {
  AutomationActivateSchema,
  AutomationAdmitDueSchema,
  AutomationCopySchema,
  AutomationCreateSchema,
  AutomationEmulateSchema,
  AutomationListSchema,
  AutomationReadSchema,
  type AutomationRecord,
  AutomationRecordSchema,
  AutomationReplayRowsSchema,
  AutomationRowsSchema,
  AutomationRunActionSchema,
  type AutomationRunRecord,
  AutomationRunRecordSchema,
  AutomationRunRowsSchema,
  AutomationRunsListSchema,
  AutomationSignalSchema,
  AutomationUpdateSchema,
  type Database,
  type EmulationReport,
  EmulationReportSchema,
  type Identity,
  OccurrenceRowsSchema,
  RequestIdentitySchema,
  ScheduleControlSchema,
  ScheduleCreateSchema,
  ScheduleListSchema,
  type SchedulePreview,
  SchedulePreviewInputSchema,
  type ScheduleRecord,
  ScheduleRecordSchema,
  ScheduleRowsSchema,
  ScheduleUpdateSchema,
  type SignalReceipt,
  SignalReceiptSchema,
  SignalRowsSchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { previewSchedule, validateScheduleSpec } from "./schedule-clock.ts";
import { CatalogError, digest } from "./validation.ts";

export class AutomationStore {
  constructor(private readonly database: Database) {}

  async create(caller: Identity, input: unknown): Promise<AutomationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.create,
        request.requestKey,
        request,
      );
      if (previous !== null) return AutomationRecordSchema.parse(previous);
      const record = AutomationRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        ownerId: identity.identityId,
        revision: 1,
        approvedRevision: null,
        activeRevision: null,
        enabled: false,
        archived: false,
        copiedFromId: null,
        title: request.title,
        purpose: request.purpose,
        actionKind: request.actionKind,
        targetId: request.targetId,
        targetRevision: request.targetRevision,
        requiredTools: [...new Set(request.requiredTools)],
        grants: [...new Set(request.grants)],
        participants: [...new Set([identity.identityId, ...request.participants])],
        readers: [...new Set(request.readers)],
        maxAttempts: request.maxAttempts,
        maxCauseDepth: request.maxCauseDepth,
        budgetLimit: request.budgetLimit,
      });
      await transaction.unsafe(AutomationSql.create, [
        identity.workspaceId,
        record.id,
        identity.identityId,
        record.enabled,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.create,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async update(caller: Identity, input: unknown): Promise<AutomationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.update,
        request.requestKey,
        request,
      );
      if (previous !== null) return AutomationRecordSchema.parse(previous);
      const current = await loadAutomation(transaction, identity, request.id);
      requireWriter(current, identity);
      if (current.revision !== request.expectedRevision) conflict();
      const updated = AutomationRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        title: request.title,
        purpose: request.purpose,
        targetId: request.targetId,
        targetRevision: request.targetRevision,
        requiredTools: [...new Set(request.requiredTools)],
        grants: [...new Set(request.grants)],
      });
      await saveAutomation(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.update,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async copy(caller: Identity, input: unknown): Promise<AutomationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationCopySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.copy,
        request.requestKey,
        request,
      );
      if (previous !== null) return AutomationRecordSchema.parse(previous);
      const source = await loadAutomation(transaction, identity, request.id);
      requireReader(source, identity);
      const copied = AutomationRecordSchema.parse({
        ...source,
        id: crypto.randomUUID(),
        ownerId: identity.identityId,
        revision: 1,
        approvedRevision: null,
        activeRevision: null,
        enabled: false,
        archived: false,
        copiedFromId: source.id,
        title: request.title,
        participants: [identity.identityId],
        readers: [],
      });
      await transaction.unsafe(AutomationSql.create, [
        identity.workspaceId,
        copied.id,
        identity.identityId,
        copied.enabled,
        copied,
      ]);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.copy,
        request.requestKey,
        request,
        copied,
      );
      return copied;
    });
  }

  async activate(caller: Identity, input: unknown): Promise<AutomationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationActivateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.activate,
        request.requestKey,
        request,
      );
      if (previous !== null) return AutomationRecordSchema.parse(previous);
      const current = await loadAutomation(transaction, identity, request.id);
      requireWriter(current, identity);
      if (current.revision !== request.expectedRevision) conflict();
      const targetRev = request.approveRevision ?? current.approvedRevision ?? current.revision;
      if (targetRev > current.revision) conflict();
      if (request.enable) checkTools(current.requiredTools, request.availableTools);
      const updated = AutomationRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        approvedRevision:
          request.approveRevision ??
          current.approvedRevision ??
          (request.enable ? targetRev : null),
        activeRevision: request.enable ? targetRev : current.activeRevision,
        enabled: request.enable,
      });
      await saveAutomation(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.activate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async read(caller: Identity, input: unknown): Promise<AutomationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const record = await loadAutomation(transaction, identity, request.id);
      requireReader(record, identity);
      return record;
    });
  }

  async list(caller: Identity, input: unknown): Promise<AutomationRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return AutomationRowsSchema.parse(
        await transaction.unsafe(AutomationSql.list, [
          identity.workspaceId,
          identity.identityId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async createSchedule(caller: Identity, input: unknown): Promise<ScheduleRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ScheduleCreateSchema.parse(input);
    validateScheduleSpec(
      request.kind,
      request.expression,
      request.intervalSeconds,
      request.runAt,
      request.timeZone,
    );
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.scheduleCreate,
        request.requestKey,
        request,
      );
      if (previous !== null) return ScheduleRecordSchema.parse(previous);
      const automation = await loadAutomation(transaction, identity, request.automationId);
      requireWriter(automation, identity);
      const record = ScheduleRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        automationId: automation.id,
        ownerId: identity.identityId,
        revision: 1,
        ownerGeneration: 1,
        pinnedAutomationRevision: automation.approvedRevision ?? automation.revision,
        title: request.title,
        kind: request.kind,
        expression: request.expression,
        intervalSeconds: request.intervalSeconds,
        runAt: request.runAt,
        timeZone: request.timeZone,
        dstPolicy: request.dstPolicy,
        missedRunPolicy: request.missedRunPolicy,
        enabled: false,
        lastAdmittedUtc: null,
        skippedCount: 0,
      });
      await transaction.unsafe(AutomationSql.scheduleCreate, [
        identity.workspaceId,
        record.id,
        record.automationId,
        identity.identityId,
        record.enabled,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.scheduleCreate,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async updateSchedule(caller: Identity, input: unknown): Promise<ScheduleRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ScheduleUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.scheduleUpdate,
        request.requestKey,
        request,
      );
      if (previous !== null) return ScheduleRecordSchema.parse(previous);
      const current = await loadSchedule(transaction, identity, request.id);
      const automation = await loadAutomation(transaction, identity, current.automationId);
      requireWriter(automation, identity);
      if (current.revision !== request.expectedRevision) conflict();
      validateScheduleSpec(
        current.kind,
        request.expression,
        request.intervalSeconds,
        request.runAt,
        request.timeZone,
      );
      const updated = ScheduleRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        title: request.title,
        expression: request.expression,
        intervalSeconds: request.intervalSeconds,
        runAt: request.runAt,
        timeZone: request.timeZone,
        dstPolicy: request.dstPolicy,
        missedRunPolicy: request.missedRunPolicy,
      });
      await saveSchedule(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.scheduleUpdate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async preview(caller: Identity, input: unknown): Promise<SchedulePreview> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SchedulePreviewInputSchema.parse(input);
    await this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
    });
    return previewSchedule(request);
  }

  async controlSchedule(caller: Identity, input: unknown): Promise<ScheduleRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ScheduleControlSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.scheduleControl,
        request.requestKey,
        request,
      );
      if (previous !== null) return ScheduleRecordSchema.parse(previous);
      const current = await loadSchedule(transaction, identity, request.id);
      const automation = await loadAutomation(transaction, identity, current.automationId);
      requireWriter(automation, identity);
      if (current.revision !== request.expectedRevision) conflict();
      if (request.enabled && (!automation.enabled || automation.approvedRevision === null))
        throw new CatalogError(ErrorCode.conflict, AutomationMessages.notReady);
      const updated = ScheduleRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        ownerGeneration: current.ownerGeneration + 1,
        enabled: request.enabled,
      });
      await saveSchedule(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.scheduleControl,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async listSchedules(caller: Identity, input: unknown): Promise<ScheduleRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ScheduleListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const rows = ScheduleRowsSchema.parse(
        await transaction.unsafe(AutomationSql.scheduleList, [
          identity.workspaceId,
          request.automationId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
      return filterReadableSchedules(transaction, identity, rows);
    });
  }

  async signal(caller: Identity, input: unknown): Promise<SignalReceipt> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationSignalSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const automation = await loadAutomation(transaction, identity, request.automationId);
      requireWriter(automation, identity);
      const payloadDigest = digest(request);
      const existing = SignalRowsSchema.parse(
        await transaction.unsafe(AutomationSql.signalRead, [
          identity.workspaceId,
          automation.id,
          request.eventKey,
        ]),
      )[0];
      if (existing) {
        if (existing.digest !== payloadDigest) conflict();
        return existing.receipt;
      }
      verifySignalGuards(automation, request);
      const run = createRunRecord(
        identity,
        automation,
        request.source,
        request.eventKey,
        request.correlationId,
        request.causeDepth,
        false,
      );
      await transaction.unsafe(AutomationSql.runCreate, [
        identity.workspaceId,
        run.id,
        automation.id,
        identity.identityId,
        run.state,
        run,
      ]);
      const receipt = SignalReceiptSchema.parse({
        eventKey: request.eventKey,
        correlationId: request.correlationId,
        automationId: automation.id,
        runId: run.id,
        pinnedAutomationRevision: run.pinnedAutomationRevision,
        admitted: true,
      });
      await transaction.unsafe(AutomationSql.signalSave, [
        identity.workspaceId,
        automation.id,
        request.eventKey,
        payloadDigest,
        receipt,
      ]);
      return receipt;
    });
  }

  async admitDue(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationAdmitDueSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.admitDue,
        request.requestKey,
        request,
      );
      if (previous !== null) return previous;
      const schedule = await loadSchedule(transaction, identity, request.scheduleId);
      const automation = await loadAutomation(transaction, identity, schedule.automationId);
      requireWriter(automation, identity);
      if (schedule.ownerGeneration !== request.ownerGeneration) conflict();
      if (!schedule.enabled || !automation.enabled)
        throw new CatalogError(ErrorCode.conflict, AutomationMessages.notReady);
      const result = await admitScheduleOccurrences(
        transaction,
        identity,
        automation,
        schedule,
        request.nowUtc,
      );
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.admitDue,
        request.requestKey,
        request,
        result,
      );
      return result;
    });
  }

  async emulate(caller: Identity, input: unknown): Promise<EmulationReport> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationEmulateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const automation = await loadAutomation(transaction, identity, request.automationId);
      requireReader(automation, identity);
      if (request.mode === EmulationMode.emulate && request.attemptLiveEscape)
        throw new CatalogError(ErrorCode.denied, AutomationMessages.emulationEscape);
      if (request.mode === EmulationMode.liveTest && !request.liveTestGranted)
        throw new CatalogError(ErrorCode.denied, AutomationMessages.liveTestDenied);
      const missingTools = automation.requiredTools.filter(
        (tool) => !request.availableTools.includes(tool),
      );
      const upcoming = request.scheduleId
        ? await previewAttachedSchedule(transaction, identity, request.scheduleId, request.fromUtc)
        : [];
      const failed = request.mockFailure !== null || missingTools.length > 0;
      const summary = failed
        ? (request.mockFailure ?? AutomationMessages.missingTool)
        : request.mode === EmulationMode.preview
          ? AutomationMessages.previewSummary
          : request.mode === EmulationMode.emulate
            ? AutomationMessages.emulateSummary
            : AutomationMessages.liveSummary;
      return EmulationReportSchema.parse({
        mode: request.mode,
        automationId: automation.id,
        automationRevision: automation.revision,
        emulated: request.mode !== EmulationMode.liveTest,
        cursorChanged: false,
        enabledChanged: false,
        succeeded: !failed,
        missingTools,
        stepSummary: summary,
        upcoming,
      });
    });
  }

  async runAction(caller: Identity, input: unknown): Promise<AutomationRunRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationRunActionSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        AutomationOperations.runAction,
        request.requestKey,
        request,
      );
      if (previous !== null) return AutomationRunRecordSchema.parse(previous);
      const current = await loadRun(transaction, identity, request.runId);
      const automation = await loadAutomation(transaction, identity, current.automationId);
      requireWriter(automation, identity);
      if (
        current.revision !== request.expectedRevision ||
        current.leaseToken !== request.leaseToken
      )
        conflict();
      if (current.uncertainEffect && request.retry && !request.reconcileUncertain)
        throw new CatalogError(ErrorCode.conflict, AutomationMessages.uncertainEffectBlocked);
      if (request.retry && current.attempts.length >= automation.maxAttempts) conflict();
      const nextLease = request.retry ? crypto.randomUUID() : current.leaseToken;
      const nextAttempts = request.retry
        ? [
            ...current.attempts,
            {
              attempt: current.attempts.length + 1,
              state: request.nextState,
              leaseToken: nextLease,
              error: request.error,
              time: Date.now(),
            },
          ]
        : current.attempts.map((entry, idx) =>
            idx === current.attempts.length - 1
              ? { ...entry, state: request.nextState, error: request.error }
              : entry,
          );
      const updated = AutomationRunRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        state: request.nextState,
        leaseToken: nextLease,
        uncertainEffect:
          request.nextState === AutomationRunState.uncertain
            ? true
            : request.reconcileUncertain
              ? false
              : current.uncertainEffect,
        output: request.output ?? current.output,
        attempts: nextAttempts,
      });
      await transaction.unsafe(AutomationSql.runUpdate, [
        identity.workspaceId,
        updated.id,
        updated.revision,
        updated.state,
        updated,
      ]);
      await saveRequest(
        transaction,
        identity,
        AutomationOperations.runAction,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async listRuns(caller: Identity, input: unknown): Promise<AutomationRunRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = AutomationRunsListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const rows = AutomationRunRowsSchema.parse(
        await transaction.unsafe(AutomationSql.runList, [
          identity.workspaceId,
          request.automationId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
      return filterReadableRuns(transaction, identity, rows);
    });
  }
}

function checkTools(requiredTools: readonly string[], availableTools: readonly string[]): void {
  for (const tool of requiredTools) {
    if (!availableTools.includes(tool))
      throw new CatalogError(ErrorCode.conflict, AutomationMessages.missingTool);
  }
}

function verifySignalGuards(
  automation: AutomationRecord,
  request: ReturnType<typeof AutomationSignalSchema.parse>,
): void {
  if (!automation.enabled || automation.activeRevision === null)
    throw new CatalogError(ErrorCode.conflict, AutomationMessages.notReady);
  if (request.expectedSignature !== null && request.signature !== request.expectedSignature)
    throw new CatalogError(ErrorCode.denied, AutomationMessages.forgedSignal);
  if (request.requiredGrant !== null && !automation.grants.includes(request.requiredGrant))
    throw new CatalogError(ErrorCode.denied, AutomationMessages.forgedSignal);
  if (request.causeDepth > automation.maxCauseDepth)
    throw new CatalogError(ErrorCode.conflict, AutomationMessages.forgedSignal);
  if (AutomationLimits.injectionPattern.test(request.payload))
    throw new CatalogError(ErrorCode.denied, AutomationMessages.forgedSignal);
}

function createRunRecord(
  identity: Identity,
  automation: AutomationRecord,
  source: string,
  eventKey: string,
  correlationId: string,
  causeDepth: number,
  emulated: boolean,
): AutomationRunRecord {
  const leaseToken = crypto.randomUUID();
  return AutomationRunRecordSchema.parse({
    id: crypto.randomUUID(),
    workspaceId: identity.workspaceId,
    automationId: automation.id,
    ownerId: identity.identityId,
    revision: 1,
    pinnedAutomationRevision: automation.activeRevision ?? automation.revision,
    targetId: automation.targetId,
    targetRevision: automation.targetRevision,
    triggerSource: source,
    eventKey,
    correlationId,
    causeDepth,
    state: AutomationRunState.requested,
    leaseToken,
    effectKey: crypto.randomUUID(),
    uncertainEffect: false,
    emulated,
    output: null,
    attempts: [
      {
        attempt: 1,
        state: AutomationRunState.requested,
        leaseToken,
        error: null,
        time: Date.now(),
      },
    ],
  });
}

async function admitScheduleOccurrences(
  transaction: Transaction,
  identity: Identity,
  automation: AutomationRecord,
  schedule: ScheduleRecord,
  nowUtc: string,
) {
  const nowMs = Date.parse(nowUtc);
  const anchor =
    schedule.lastAdmittedUtc ?? new Date(nowMs - AutomationLimits.hourMs).toISOString();
  const preview = previewSchedule(
    {
      kind: schedule.kind,
      expression: schedule.expression,
      intervalSeconds: schedule.intervalSeconds,
      runAt: schedule.runAt,
      timeZone: schedule.timeZone,
      dstPolicy: schedule.dstPolicy,
      fromUtc: anchor,
      count: AutomationLimits.maxPreview,
    },
    nowMs,
  );
  const due = preview.occurrences.filter((entry) => Date.parse(entry.utcTime) <= nowMs);
  const limit =
    schedule.missedRunPolicy === MissedRunPolicy.skip
      ? 0
      : schedule.missedRunPolicy === MissedRunPolicy.catchUpOne
        ? 1
        : AutomationLimits.maxCatchUp;
  const selected = due.slice(0, limit);
  const skipped = Math.max(0, due.length - selected.length);
  const admittedRunIds: string[] = [];
  for (const occurrence of selected) {
    const run = createRunRecord(
      identity,
      automation,
      schedule.id,
      occurrence.occurrenceKey,
      schedule.id,
      0,
      false,
    );
    const inserted = OccurrenceRowsSchema.parse(
      await transaction.unsafe(AutomationSql.occurrenceSave, [
        identity.workspaceId,
        schedule.id,
        occurrence.occurrenceKey,
        run.id,
      ]),
    );
    if (inserted.length === 0) continue;
    await transaction.unsafe(AutomationSql.runCreate, [
      identity.workspaceId,
      run.id,
      automation.id,
      identity.identityId,
      run.state,
      run,
    ]);
    admittedRunIds.push(run.id);
  }
  const updated = ScheduleRecordSchema.parse({
    ...schedule,
    revision: schedule.revision + 1,
    lastAdmittedUtc: nowUtc,
    skippedCount: schedule.skippedCount + skipped,
  });
  await saveSchedule(transaction, identity, updated);
  return { scheduleId: schedule.id, admittedRunIds, skippedCount: skipped };
}

async function previewAttachedSchedule(
  transaction: Transaction,
  identity: Identity,
  scheduleId: string,
  fromUtc: string,
) {
  const schedule = await loadSchedule(transaction, identity, scheduleId);
  return previewSchedule({
    kind: schedule.kind,
    expression: schedule.expression,
    intervalSeconds: schedule.intervalSeconds,
    runAt: schedule.runAt,
    timeZone: schedule.timeZone,
    dstPolicy: schedule.dstPolicy,
    fromUtc,
    count: 3,
  }).occurrences;
}

async function filterReadableSchedules(
  transaction: Transaction,
  identity: Identity,
  rows: readonly ScheduleRecord[],
): Promise<ScheduleRecord[]> {
  const out: ScheduleRecord[] = [];
  for (const row of rows) {
    const automation = await loadAutomation(transaction, identity, row.automationId);
    if (canRead(automation, identity)) out.push(row);
  }
  return out;
}

async function filterReadableRuns(
  transaction: Transaction,
  identity: Identity,
  rows: readonly AutomationRunRecord[],
): Promise<AutomationRunRecord[]> {
  const out: AutomationRunRecord[] = [];
  for (const row of rows) {
    const automation = await loadAutomation(transaction, identity, row.automationId);
    if (canRead(automation, identity)) out.push(row);
  }
  return out;
}

function canRead(record: AutomationRecord, identity: Identity): boolean {
  return (
    record.ownerId === identity.identityId ||
    record.participants.includes(identity.identityId) ||
    record.readers.includes(identity.identityId)
  );
}

function requireReader(record: AutomationRecord, identity: Identity): void {
  if (!canRead(record, identity)) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

function requireWriter(record: AutomationRecord, identity: Identity): void {
  if (record.ownerId !== identity.identityId && !record.participants.includes(identity.identityId))
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadAutomation(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<AutomationRecord> {
  const record = AutomationRowsSchema.parse(
    await transaction.unsafe(AutomationSql.read, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, AutomationMessages.missing);
  return record;
}

async function saveAutomation(
  transaction: Transaction,
  identity: Identity,
  record: AutomationRecord,
): Promise<void> {
  await transaction.unsafe(AutomationSql.update, [
    identity.workspaceId,
    record.id,
    record.revision,
    record.enabled,
    record,
  ]);
}

async function loadSchedule(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<ScheduleRecord> {
  const record = ScheduleRowsSchema.parse(
    await transaction.unsafe(AutomationSql.scheduleRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, AutomationMessages.missing);
  return record;
}

async function saveSchedule(
  transaction: Transaction,
  identity: Identity,
  record: ScheduleRecord,
): Promise<void> {
  await transaction.unsafe(AutomationSql.scheduleUpdate, [
    identity.workspaceId,
    record.id,
    record.revision,
    record.enabled,
    record.ownerGeneration,
    record,
  ]);
}

async function loadRun(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<AutomationRunRecord> {
  const record = AutomationRunRowsSchema.parse(
    await transaction.unsafe(AutomationSql.runRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, AutomationMessages.missing);
  return record;
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<unknown> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [AutomationLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = AutomationReplayRowsSchema.parse(
    await transaction.unsafe(AutomationSql.replay, [
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ]),
  )[0];
  if (!previous) return null;
  if (previous.digest !== digest(request)) conflict();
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
  await transaction.unsafe(AutomationSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
