import {
  CatalogKind,
  CatalogSql,
  CatalogState,
  ErrorCode,
  Text,
  VerificationLimits,
  VerificationOperations,
  VerificationSql,
  VerificationStatus,
} from "@titan/constants";
import { CatalogMessages, VerificationMessages } from "@titan/messages";
import {
  type CatalogRecord,
  CatalogRowsSchema,
  type Database,
  DryRunInputSchema,
  type DryRunPlan,
  DryRunPlanSchema,
  type ExportBundle,
  ExportBundleSchema,
  ExportInputSchema,
  type Identity,
  type PublicationRecord,
  PublicationRecordSchema,
  PublishInputSchema,
  RequestIdentitySchema,
  type Transaction,
  VerificationReplayRowsSchema,
  type VerificationReport,
  VerificationReportRowsSchema,
  VerificationReportSchema,
  VerifyInputSchema,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, dependencies, digest } from "./validation.ts";

export class VerificationStore {
  constructor(private readonly database: Database) {}

  async dryRun(caller: Identity, input: unknown): Promise<DryRunPlan> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = DryRunInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const record = await loadReadableItem(
        transaction,
        identity,
        request.itemId,
        request.revision,
      );
      const resolved = await resolveDependencies(transaction, identity, record, false);
      const stepCount =
        record.content.kind === CatalogKind.workflow ? record.content.steps.length : 1;
      return DryRunPlanSchema.parse({
        itemId: record.id,
        kind: record.content.kind,
        revision: record.revision,
        digest: record.digest,
        requiredPermissions:
          record.content.kind === CatalogKind.workflow
            ? [VerificationLimits.readPermission, VerificationLimits.runPermission]
            : [VerificationLimits.readPermission],
        requiredTools: resolved.map((entry) => entry.content.title),
        dependencies: resolved.map((entry) => ({
          id: entry.id,
          revision: entry.revision,
          kind: entry.content.kind,
          title: entry.content.title,
        })),
        estimatedBudget:
          VerificationLimits.baseBudgetCost + stepCount * VerificationLimits.stepBudgetCost,
        dispatched: false,
        executed: false,
        reservedBudget: 0,
        filesChanged: [],
      });
    });
  }

  async verify(caller: Identity, input: unknown): Promise<VerificationReport> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = VerifyInputSchema.parse(input);
    checkSafeProofText(request.proofSource);
    checkSafeProofText(request.evidenceSummary);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        VerificationOperations.verify,
        request.requestKey,
        request,
      );
      if (previous !== null) return VerificationReportSchema.parse(previous);
      const item = await loadReadableItem(transaction, identity, request.itemId, request.revision);
      const report = VerificationReportSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        itemId: item.id,
        revision: item.revision,
        contentDigest: item.digest,
        property: request.property,
        status: request.status,
        evidenceSummary: request.evidenceSummary,
        proofSource: request.proofSource,
        authorId: identity.identityId,
        recordedAt: Date.now(),
      });
      await transaction.unsafe(VerificationSql.reportUpsert, [
        identity.workspaceId,
        report.itemId,
        report.revision,
        report.property,
        report.status,
        report,
      ]);
      await saveRequest(
        transaction,
        identity,
        VerificationOperations.verify,
        request.requestKey,
        request,
        report,
      );
      return report;
    });
  }

  async publish(caller: Identity, input: unknown): Promise<PublicationRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = PublishInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        VerificationOperations.publish,
        request.requestKey,
        request,
      );
      if (previous !== null) return PublicationRecordSchema.parse(previous);
      const item = await loadReadableItem(transaction, identity, request.itemId, null);
      if (item.revision !== request.expectedRevision) conflict();
      const reports = VerificationReportRowsSchema.parse(
        await transaction.unsafe(VerificationSql.reportsByRevision, [
          identity.workspaceId,
          item.id,
          item.revision,
        ]),
      ).map((row) => row.record);
      verifyRequiredReports(reports, item.digest, request.requiredProperties);
      const publication = PublicationRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        itemId: item.id,
        kind: item.content.kind,
        revision: item.revision,
        contentDigest: item.digest,
        verifiedProperties: request.requiredProperties,
        publishedBy: identity.identityId,
        publishedAt: Date.now(),
      });
      await transaction.unsafe(VerificationSql.publicationUpsert, [
        identity.workspaceId,
        publication.itemId,
        publication.revision,
        publication,
      ]);
      await saveRequest(
        transaction,
        identity,
        VerificationOperations.publish,
        request.requestKey,
        request,
        publication,
      );
      return publication;
    });
  }

  async exportItem(caller: Identity, input: unknown): Promise<ExportBundle> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ExportInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const root = await loadReadableItem(transaction, identity, request.itemId, request.revision);
      const deps = request.includeDependencies
        ? await resolveDependencies(transaction, identity, root, true)
        : [];
      const redacted = new Set<string>();
      const entries = [root, ...deps].map((item) => ({
        id: item.id,
        kind: item.content.kind,
        revision: item.revision,
        digest: item.digest,
        state: item.state,
        content: scrubObject(item.content, item.id, redacted),
      }));
      const byteLength = Buffer.byteLength(JSON.stringify(entries));
      if (byteLength > request.maxBytes)
        throw new CatalogError(ErrorCode.invalid, VerificationMessages.exportLimit);
      return ExportBundleSchema.parse({
        rootId: root.id,
        rootRevision: root.revision,
        entries,
        byteLength,
        secretsExcluded: true,
        redactedFieldCount: redacted.size,
      });
    });
  }
}

function checkSafeProofText(value: string): void {
  if (VerificationLimits.unsafePathPattern.test(value))
    throw new CatalogError(ErrorCode.invalid, VerificationMessages.unsafeProofInput);
}

function verifyRequiredReports(
  reports: readonly VerificationReport[],
  expectedDigest: string,
  requiredProperties: readonly string[],
): void {
  for (const property of requiredProperties) {
    const matched = reports.find(
      (entry) =>
        entry.property === property &&
        entry.status === VerificationStatus.passed &&
        entry.contentDigest === expectedDigest,
    );
    if (!matched) throw new CatalogError(ErrorCode.conflict, VerificationMessages.missingProof);
  }
}

async function loadReadableItem(
  transaction: Transaction,
  identity: Identity,
  itemId: string,
  revision: number | null,
): Promise<CatalogRecord> {
  const row = CatalogRowsSchema.parse(
    await transaction.unsafe(CatalogSql.read, [
      identity.workspaceId,
      itemId,
      revision,
      identity.identityId,
      identity.contextId ?? null,
    ]),
  )[0]?.record;
  if (!row) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  return row;
}

async function resolveDependencies(
  transaction: Transaction,
  identity: Identity,
  root: CatalogRecord,
  allowRetired: boolean,
): Promise<CatalogRecord[]> {
  const refs = dependencies(root.content).slice(0, VerificationLimits.maxDependencies);
  const seen = new Set<string>();
  const resolved: CatalogRecord[] = [];
  for (const ref of refs) {
    const key = ref.id + Text.colon + String(ref.revision);
    if (seen.has(key)) continue;
    seen.add(key);
    const dep = await loadReadableItem(transaction, identity, ref.id, ref.revision);
    if (!allowRetired && dep.state === CatalogState.retired)
      throw new CatalogError(ErrorCode.dependencies, VerificationMessages.retiredDependency);
    resolved.push(dep);
  }
  return resolved;
}

function scrubObject(value: Record<string, unknown>, prefix: string, redacted: Set<string>) {
  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    out[key] = scrubField(key, item, prefix + Text.colon + key, redacted);
  }
  return out;
}

function scrubField(key: string, value: unknown, path: string, redacted: Set<string>): unknown {
  if (VerificationLimits.secretKeyPattern.test(key) && value !== null) {
    redacted.add(path);
    return VerificationLimits.redacted;
  }
  if (Array.isArray(value))
    return value.map((entry, idx) =>
      scrubArrayItem(entry, path + Text.colon + String(idx), redacted),
    );
  if (value !== null && typeof value === VerificationLimits.objectType)
    return scrubObject(Object(value), path, redacted);
  return value;
}

function scrubArrayItem(entry: unknown, path: string, redacted: Set<string>): unknown {
  if (entry !== null && typeof entry === VerificationLimits.objectType && !Array.isArray(entry))
    return scrubObject(Object(entry), path, redacted);
  return entry;
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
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
      VerificationLimits.view,
      identity.workspaceId,
      identity.identityId,
      operation,
      requestKey,
    ].join(Text.colon),
  ]);
  const previous = VerificationReplayRowsSchema.parse(
    await transaction.unsafe(VerificationSql.replay, [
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
  await transaction.unsafe(VerificationSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
