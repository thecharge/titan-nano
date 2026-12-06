import {
  CatalogSql,
  ErrorCode,
  OrgLifecycleAction,
  OrgLimits,
  OrgMemberAction,
  OrgMemberRole,
  OrgOperations,
  OrgSql,
  Text,
} from "@titan/constants";
import { CatalogMessages, OrgMessages } from "@titan/messages";
import {
  type Database,
  type Identity,
  type OrgAccountRecord,
  OrgAccountRecordSchema,
  OrgAccountRowsSchema,
  type OrgBillingApplyInput,
  OrgBillingApplySchema,
  type OrgCatalogRecord,
  OrgCatalogRecordSchema,
  OrgCatalogRowsSchema,
  OrgCatalogSaveSchema,
  type OrgLifecycleInput,
  OrgLifecycleInputSchema,
  OrgListSchema,
  type OrgMemberActionInput,
  OrgMemberActionInputSchema,
  type OrgMemberRecord,
  OrgOnboardSchema,
  type OrgPlanSpec,
  OrgReadSchema,
  OrgReplayRowsSchema,
  type OrgServiceSpec,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { CatalogError, digest } from "./validation.ts";

export class OrganizationStore {
  constructor(private readonly database: Database) {}

  async catalogSave(caller: Identity, input: unknown): Promise<OrgCatalogRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = OrgCatalogSaveSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        OrgOperations.catalogSave,
        request.requestKey,
        request,
      );
      if (previous !== null) return OrgCatalogRecordSchema.parse(previous);
      validateCatalog(request.services, request.plans);
      const existing = await maybeLoadCatalog(transaction, identity);
      const record = OrgCatalogRecordSchema.parse({
        workspaceId: identity.workspaceId,
        revision: (existing?.revision ?? 0) + 1,
        productName: request.productName,
        services: request.services,
        plans: request.plans,
      });
      await transaction.unsafe(OrgSql.catalogUpsert, [
        identity.workspaceId,
        record.revision,
        record,
      ]);
      await saveRequest(
        transaction,
        identity,
        OrgOperations.catalogSave,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async onboard(caller: Identity, input: unknown): Promise<OrgAccountRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = OrgOnboardSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        OrgOperations.onboard,
        request.requestKey,
        request,
      );
      if (previous !== null) return OrgAccountRecordSchema.parse(previous);
      const record = OrgAccountRecordSchema.parse({
        id: crypto.randomUUID(),
        workspaceId: identity.workspaceId,
        revision: 1,
        name: request.name,
        kind: request.kind,
        seatLimit: request.seatLimit,
        members: [
          {
            memberId: request.ownerMemberId,
            role: OrgMemberRole.owner,
            enrolled: true,
            activeWorkspaceId: identity.workspaceId,
            delegatedBy: null,
          },
        ],
        billingMode: request.billingMode,
        planKey: request.planKey,
        scheduledPlanKey: null,
        budgetLimit: request.budgetLimit,
        usageConsumed: 0,
        processedEventIds: [],
        archived: false,
        legalHold: false,
        retainedExportCount: 0,
        activeItemIds: [...new Set(request.initialItemIds)],
        purgedTombstoneIds: [],
      });
      await saveOrg(transaction, identity, record);
      await saveRequest(
        transaction,
        identity,
        OrgOperations.onboard,
        request.requestKey,
        request,
        record,
      );
      return record;
    });
  }

  async memberAction(caller: Identity, input: unknown): Promise<OrgAccountRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = OrgMemberActionInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        OrgOperations.memberAction,
        request.requestKey,
        request,
      );
      if (previous !== null) return OrgAccountRecordSchema.parse(previous);
      const org = await loadOrg(transaction, identity, request.orgId);
      if (org.revision !== request.expectedRevision) conflict();
      const nextMembers = applyMemberAction(org, request);
      const updated = OrgAccountRecordSchema.parse({
        ...org,
        revision: org.revision + 1,
        members: nextMembers,
      });
      await saveOrg(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        OrgOperations.memberAction,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async billingApply(caller: Identity, input: unknown): Promise<OrgAccountRecord> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = OrgBillingApplySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        OrgOperations.billingApply,
        request.requestKey,
        request,
      );
      if (previous !== null) return OrgAccountRecordSchema.parse(previous);
      const org = await loadOrg(transaction, identity, request.orgId);
      if (org.revision !== request.expectedRevision) conflict();
      const updated = applyBillingUpdate(org, request);
      if (updated.revision !== org.revision) await saveOrg(transaction, identity, updated);
      await saveRequest(
        transaction,
        identity,
        OrgOperations.billingApply,
        request.requestKey,
        request,
        updated,
      );
      return updated;
    });
  }

  async lifecycle(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = OrgLifecycleInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, true);
      const previous = await replay(
        transaction,
        identity,
        OrgOperations.lifecycle,
        request.requestKey,
        request,
      );
      if (previous !== null) return previous;
      const org = await loadOrg(transaction, identity, request.orgId);
      if (org.revision !== request.expectedRevision) conflict();
      const outcome = applyLifecycleAction(org, request);
      await saveOrg(transaction, identity, outcome.account);
      await saveRequest(
        transaction,
        identity,
        OrgOperations.lifecycle,
        request.requestKey,
        request,
        outcome,
      );
      return outcome;
    });
  }

  async read(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = OrgReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const account = await loadOrg(transaction, identity, request.orgId);
      const catalog = await maybeLoadCatalog(transaction, identity);
      return { account, catalog };
    });
  }

  async list(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = OrgListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const accounts = OrgAccountRowsSchema.parse(
        await transaction.unsafe(OrgSql.orgList, [identity.workspaceId, request.limit]),
      ).map((row) => row.record);
      const catalog = await maybeLoadCatalog(transaction, identity);
      return { accounts, catalog };
    });
  }
}

function validateCatalog(services: readonly OrgServiceSpec[], plans: readonly OrgPlanSpec[]): void {
  const byKey = new Map(services.map((service) => [service.key, service]));
  for (const service of services) {
    if (service.dependsOn.some((dep) => !byKey.has(dep)))
      throw new CatalogError(ErrorCode.conflict, OrgMessages.unknownService);
  }
  detectServiceCycles(byKey);
  for (const plan of plans) {
    validatePlanServices(plan, byKey);
  }
}

function validatePlanServices(plan: OrgPlanSpec, byKey: ReadonlyMap<string, OrgServiceSpec>): void {
  for (const key of plan.includedServices) {
    const service = byKey.get(key);
    if (!service) throw new CatalogError(ErrorCode.conflict, OrgMessages.unknownService);
    if (plan.publiclyListed && service.privateOnly)
      throw new CatalogError(ErrorCode.conflict, OrgMessages.privateExposure);
  }
}

function detectServiceCycles(byKey: ReadonlyMap<string, OrgServiceSpec>): void {
  const visited = new Set<string>();
  const stack = new Set<string>();
  const visit = (key: string): void => {
    if (stack.has(key)) throw new CatalogError(ErrorCode.conflict, OrgMessages.serviceCycle);
    if (visited.has(key)) return;
    stack.add(key);
    for (const dep of byKey.get(key)?.dependsOn ?? []) visit(dep);
    stack.delete(key);
    visited.add(key);
  };
  for (const key of byKey.keys()) visit(key);
}

function applyMemberAction(
  org: OrgAccountRecord,
  request: OrgMemberActionInput,
): readonly OrgMemberRecord[] {
  const existing = org.members.find((member) => member.memberId === request.memberId);
  if (request.action === OrgMemberAction.invite) {
    if (existing) return org.members;
    if (org.members.length >= org.seatLimit)
      throw new CatalogError(ErrorCode.conflict, OrgMessages.seatLimitReached);
    return [
      ...org.members,
      {
        memberId: request.memberId,
        role: request.role ?? OrgMemberRole.member,
        enrolled: false,
        activeWorkspaceId: org.workspaceId,
        delegatedBy: null,
      },
    ];
  }
  if (!existing) throw new CatalogError(ErrorCode.missing, OrgMessages.memberMissing);
  if (request.action === OrgMemberAction.remove) {
    const remaining = org.members.filter((member) => member.memberId !== request.memberId);
    if (!remaining.some((member) => member.role === OrgMemberRole.owner))
      throw new CatalogError(ErrorCode.conflict, OrgMessages.lastOwner);
    return remaining;
  }
  if (request.action === OrgMemberAction.transferOwner) {
    return org.members.map((member) =>
      member.memberId === request.memberId
        ? { ...member, role: OrgMemberRole.owner, enrolled: true }
        : member.role === OrgMemberRole.owner
          ? { ...member, role: OrgMemberRole.admin }
          : member,
    );
  }
  return org.members.map((member) =>
    member.memberId === request.memberId ? updateExistingMember(member, request) : member,
  );
}

function updateExistingMember(
  member: OrgMemberRecord,
  request: OrgMemberActionInput,
): OrgMemberRecord {
  if (request.action === OrgMemberAction.enroll) return { ...member, enrolled: true };
  if (request.action === OrgMemberAction.delegate) {
    return {
      ...member,
      role: OrgMemberRole.delegate,
      delegatedBy: request.delegatedBy,
    };
  }
  return {
    ...member,
    activeWorkspaceId: request.targetWorkspaceId ?? member.activeWorkspaceId,
  };
}

function applyBillingUpdate(
  org: OrgAccountRecord,
  request: OrgBillingApplyInput,
): OrgAccountRecord {
  if (request.providerEventId !== null && org.processedEventIds.includes(request.providerEventId)) {
    return org;
  }
  const nextUsage = org.usageConsumed + request.usageDelta;
  if (nextUsage > org.budgetLimit)
    throw new CatalogError(ErrorCode.conflict, OrgMessages.budgetExceeded);
  return OrgAccountRecordSchema.parse({
    ...org,
    revision: org.revision + 1,
    billingMode: request.billingMode ?? org.billingMode,
    planKey: request.planKey ?? org.planKey,
    scheduledPlanKey:
      request.scheduledPlanKey !== null ? request.scheduledPlanKey : org.scheduledPlanKey,
    usageConsumed: nextUsage,
    processedEventIds:
      request.providerEventId !== null
        ? [...org.processedEventIds, request.providerEventId].slice(-OrgLimits.maxEvents)
        : org.processedEventIds,
  });
}

function restoreLifecycleItems(
  itemIds: readonly string[],
  tombstones: ReadonlySet<string>,
  active: string[],
): string[] {
  const blocked: string[] = [];
  for (const id of itemIds) {
    if (tombstones.has(id)) blocked.push(id);
    else if (!active.includes(id)) active.push(id);
  }
  return blocked;
}

function applyLifecycleAction(org: OrgAccountRecord, request: OrgLifecycleInput) {
  if (request.action === OrgLifecycleAction.purgeItem && org.legalHold)
    throw new CatalogError(ErrorCode.conflict, OrgMessages.holdActive);
  const tombstones = new Set(org.purgedTombstoneIds);
  let active = [...org.activeItemIds];
  if (request.action === OrgLifecycleAction.purgeItem) {
    for (const id of request.itemIds) tombstones.add(id);
    active = active.filter((id) => !tombstones.has(id));
  }
  const blockedResurrectionIds =
    request.action === OrgLifecycleAction.restorePoint
      ? restoreLifecycleItems(request.itemIds, tombstones, active)
      : [];
  const account = OrgAccountRecordSchema.parse({
    ...org,
    revision: org.revision + 1,
    archived: request.action === OrgLifecycleAction.archive ? true : org.archived,
    legalHold:
      request.action === OrgLifecycleAction.placeHold
        ? true
        : request.action === OrgLifecycleAction.releaseHold
          ? false
          : org.legalHold,
    retainedExportCount:
      request.action === OrgLifecycleAction.exportCopy
        ? org.retainedExportCount + 1
        : org.retainedExportCount,
    activeItemIds: active,
    purgedTombstoneIds: [...tombstones],
  });
  return {
    account,
    retainedCopyCount: account.retainedExportCount,
    blockedResurrectionIds,
  };
}

function conflict(): never {
  throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

async function maybeLoadCatalog(
  transaction: Transaction,
  identity: Identity,
): Promise<OrgCatalogRecord | null> {
  return (
    OrgCatalogRowsSchema.parse(
      await transaction.unsafe(OrgSql.catalogRead, [identity.workspaceId]),
    )[0]?.record ?? null
  );
}

async function loadOrg(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<OrgAccountRecord> {
  const record = OrgAccountRowsSchema.parse(
    await transaction.unsafe(OrgSql.orgRead, [identity.workspaceId, id]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, OrgMessages.missing);
  return record;
}

async function saveOrg(
  transaction: Transaction,
  identity: Identity,
  record: OrgAccountRecord,
): Promise<void> {
  await transaction.unsafe(OrgSql.orgUpsert, [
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
): Promise<unknown> {
  await transaction.unsafe(CatalogSql.requestLock, [
    [OrgLimits.view, identity.workspaceId, identity.identityId, operation, requestKey].join(
      Text.colon,
    ),
  ]);
  const previous = OrgReplayRowsSchema.parse(
    await transaction.unsafe(OrgSql.replay, [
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
  await transaction.unsafe(OrgSql.saveRequest, [
    identity.workspaceId,
    identity.identityId,
    operation,
    requestKey,
    digest(request),
    response,
  ]);
}
