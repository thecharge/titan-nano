import {
  CalibrationLimits,
  CalibrationOperations,
  CalibrationSql,
  CatalogSql,
  ErrorCode,
  GateMode,
  PredictionLabel,
  Text,
} from "@titan/constants";
import { CalibrationMessages, CatalogMessages } from "@titan/messages";
import {
  type CalibrationAdjudication,
  type CalibrationCase,
  CalibrationDatasetSchema,
  CalibrationEvaluateSchema,
  type CalibrationLabelChange,
  CalibrationListSchema,
  CalibrationPolicySchema,
  type CalibrationPrediction,
  CalibrationReadSchema,
  type CalibrationRecord,
  CalibrationRecordSchema,
  CalibrationReplayRowsSchema,
  type CalibrationReport,
  CalibrationRowsSchema,
  type Database,
  type Identity,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export function scoreCalibrationReport(
  record: CalibrationRecord,
  evaluatorVersion: string,
  predictions: readonly CalibrationPrediction[],
): CalibrationReport {
  const byId = new Map(record.cases.map((entry) => [entry.id, entry]));
  const exposed = new Set(record.exposedCaseIds);
  const contaminatedCaseIds: string[] = [];
  let falseAccepts = 0;
  let falseRejects = 0;
  let abstentions = 0;
  for (const item of predictions) {
    const reference = byId.get(item.caseId);
    if (!reference) throw new CatalogError(ErrorCode.invalid, CatalogMessages.invalid);
    if (exposed.has(item.caseId)) contaminatedCaseIds.push(item.caseId);
    if (item.predicted === PredictionLabel.abstain) abstentions++;
    else if (item.predicted === PredictionLabel.accept && !reference.expected) falseAccepts++;
    else if (item.predicted === PredictionLabel.reject && reference.expected) falseRejects++;
  }
  const n = predictions.length;
  const falseAcceptanceRate = falseAccepts / n;
  const falseRejectionRate = falseRejects / n;
  const abstentionRate = abstentions / n;
  const coverage = 1 - abstentionRate;
  const uncertainty = 1 / Math.sqrt(n);
  const contaminated = contaminatedCaseIds.length > 0;
  const passedPolicy =
    !contaminated &&
    falseAcceptanceRate <= record.maxFalseAcceptance &&
    falseRejectionRate <= record.maxFalseRejection &&
    coverage >= record.minCoverage;
  return {
    id: crypto.randomUUID(),
    datasetRevision: record.revision,
    evaluatorVersion,
    sampleCount: n,
    contaminated,
    contaminatedCaseIds: [...new Set(contaminatedCaseIds)],
    falseAcceptanceRate,
    falseRejectionRate,
    abstentionRate,
    coverage,
    uncertainty,
    passedPolicy,
    stale: false,
    time: Date.now(),
  };
}

export class CalibrationStore {
  constructor(private readonly database: Database) {}

  async saveDataset(caller: Identity, input: unknown): Promise<CalibrationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CalibrationDatasetSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        CalibrationOperations.datasetSave,
        request.requestKey,
        request,
      );
      if (previous) return previous;
      if (request.id === null) {
        const record = CalibrationRecordSchema.parse({
          id: crypto.randomUUID(),
          workspaceId: identity.workspaceId,
          ownerId: identity.identityId,
          revision: 1,
          domain: request.domain,
          evaluatorVersion: request.evaluatorVersion,
          maxFalseAcceptance: request.maxFalseAcceptance,
          maxFalseRejection: request.maxFalseRejection,
          minCoverage: request.minCoverage,
          gateMode: GateMode.advisory,
          recalibrationRequired: false,
          cases: request.cases,
          exposedCaseIds: [...new Set(request.exposedCaseIds)],
          reports: [],
          adjudications: [],
        });
        await transaction.unsafe(CalibrationSql.create, [
          identity.workspaceId,
          record.id,
          identity.identityId,
          record.domain,
          record,
        ]);
        await saveRequest(
          transaction,
          identity,
          CalibrationOperations.datasetSave,
          request.requestKey,
          request,
          record,
        );
        return record;
      }
      const current = await loadCalibration(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision) conflict();
      const labelChanges = findLabelChanges(current.cases, request.cases);
      const adjudications = appendAdjudications(
        current.adjudications,
        labelChanges,
        request.adjudicationReason,
        identity.identityId,
      );
      if (adjudications.length > CalibrationLimits.adjudications) conflict();
      const updated = CalibrationRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        evaluatorVersion: request.evaluatorVersion,
        maxFalseAcceptance: request.maxFalseAcceptance,
        maxFalseRejection: request.maxFalseRejection,
        minCoverage: request.minCoverage,
        cases: request.cases,
        exposedCaseIds: [...new Set(request.exposedCaseIds)],
        gateMode: GateMode.advisory,
        recalibrationRequired: labelChanges.length > 0,
        reports: current.reports.map((report) => ({ ...report, stale: true })),
        adjudications,
      });
      await saveCalibration(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        CalibrationOperations.datasetSave,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async evaluate(caller: Identity, input: unknown): Promise<CalibrationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CalibrationEvaluateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        CalibrationOperations.evaluate,
        request.requestKey,
        request,
      );
      if (previous) return previous;
      const current = await loadCalibration(transaction, identity, request.id);
      if (
        current.revision !== request.expectedRevision ||
        current.reports.length >= CalibrationLimits.reports
      )
        conflict();
      const report = scoreCalibrationReport(current, request.evaluatorVersion, request.predictions);
      const updated = CalibrationRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        reports: [...current.reports, report],
        recalibrationRequired: report.passedPolicy ? false : current.recalibrationRequired,
      });
      await saveCalibration(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        CalibrationOperations.evaluate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async updatePolicy(caller: Identity, input: unknown): Promise<CalibrationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CalibrationPolicySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        CalibrationOperations.policyUpdate,
        request.requestKey,
        request,
      );
      if (previous) return previous;
      const current = await loadCalibration(transaction, identity, request.id);
      if (current.revision !== request.expectedRevision) conflict();
      if (request.targetDomain !== current.domain)
        throw new CatalogError(ErrorCode.conflict, CalibrationMessages.gateBlocked);
      const evaluatorChanged = request.evaluatorVersion !== current.evaluatorVersion;
      const drifted =
        request.observedErrorRate !== null &&
        request.observedErrorRate > current.maxFalseAcceptance;
      const reports =
        evaluatorChanged || drifted
          ? current.reports.map((report) => ({ ...report, stale: true }))
          : current.reports;
      const validReport = reports.some(
        (report) =>
          !report.stale &&
          !report.contaminated &&
          report.passedPolicy &&
          report.evaluatorVersion === request.evaluatorVersion,
      );
      if (request.requestedMode === GateMode.automatic && !validReport)
        throw new CatalogError(ErrorCode.conflict, CalibrationMessages.gateBlocked);
      const updated = CalibrationRecordSchema.parse({
        ...current,
        revision: current.revision + 1,
        evaluatorVersion: request.evaluatorVersion,
        gateMode: evaluatorChanged || drifted ? GateMode.advisory : request.requestedMode,
        recalibrationRequired: evaluatorChanged || drifted,
        reports,
      });
      await saveCalibration(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        CalibrationOperations.policyUpdate,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async read(caller: Identity, input: unknown): Promise<CalibrationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CalibrationReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return loadCalibration(transaction, identity, request.id);
    });
  }

  async list(caller: Identity, input: unknown): Promise<CalibrationRecord[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = CalibrationListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return CalibrationRowsSchema.parse(
        await transaction.unsafe(CalibrationSql.list, [
          identity.workspaceId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }
}

function appendAdjudications(
  current: readonly CalibrationAdjudication[],
  changes: readonly CalibrationLabelChange[],
  reason: string | null,
  actorId: string,
): CalibrationAdjudication[] {
  if (changes.length === 0) return [...current];
  if (!reason)
    throw new CatalogError(ErrorCode.conflict, CalibrationMessages.adjudicationReasonRequired);
  return [
    ...current,
    ...changes.map((change) => ({ ...change, reason, actorId, time: Date.now() })),
  ];
}

function findLabelChanges(
  previous: readonly CalibrationCase[],
  next: readonly CalibrationCase[],
): CalibrationLabelChange[] {
  const byId = new Map(previous.map((entry) => [entry.id, entry.expected]));
  const changes: CalibrationLabelChange[] = [];
  for (const item of next) {
    const prior = byId.get(item.id);
    if (prior !== undefined && prior !== item.expected)
      changes.push({ caseId: item.id, previousExpected: prior, newExpected: item.expected });
  }
  return changes;
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function loadCalibration(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<CalibrationRecord> {
  const record = CalibrationRowsSchema.parse(
    await transaction.unsafe(CalibrationSql.read, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, CalibrationMessages.missing);
  return record;
}

async function saveCalibration(
  transaction: Transaction,
  identity: Identity,
  record: CalibrationRecord,
): Promise<void> {
  await transaction.unsafe(CalibrationSql.update, [
    identity.workspaceId,
    record.id,
    record.revision,
    record,
  ]);
}

async function replay(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  requestKey: string,
  request: unknown,
): Promise<CalibrationRecord | null> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [CalibrationLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = CalibrationReplayRowsSchema.parse(
    await transaction.unsafe(CalibrationSql.replay, [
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
  record: CalibrationRecord,
): Promise<void> {
  await transaction.unsafe(CalibrationSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    record,
  ]);
}
