import {
  AdapterBlueprints,
  AdapterKitSettings,
  AdapterLimits,
  AdapterOperations,
  CatalogKind,
  DashboardControlValues,
  DashboardSettings,
  ErrorCode,
  ExecutorLimits,
  ExecutorOperations,
  FederationOperations,
  OperationName,
  OrgLimits,
  OrgOperations,
  ReliabilityLimits,
  ReliabilityOperations,
  TextSymbol,
} from "@titan/constants";
import {
  AdapterMessages,
  adapterBlueprintCard,
  adapterCard,
  adapterEventCard,
  adaptersPage,
  dashboardDatalistOption,
  deadLetterCard,
  ExecutorMessages,
  executorCard,
  executorJobCard,
  executorsPage,
  federationGraphCard,
  federationNodeCard,
  OrgMessages,
  orgCard,
  orgCatalogCard,
  orgsPage,
  ReliabilityMessages,
  reliabilityPage,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  AdapterListOutputSchema,
  CatalogResultSchema,
  DeadLetterListOutputSchema,
  ExecutorListResultSchema,
  FederationListResultSchema,
  type Identity,
  type OperationDefinition,
  OrgListResultSchema,
} from "@titan/types";
import { findOperation, invoke } from "./registry.ts";

export function operationsTitle(view: string): string | null {
  if (view === ExecutorLimits.view) return ExecutorMessages.title;
  if (view === ReliabilityLimits.view) return ReliabilityMessages.title;
  if (view === AdapterLimits.view) return AdapterMessages.title;
  if (view === OrgLimits.view) return OrgMessages.title;
  return null;
}

export async function operationsPage(
  view: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string | null> {
  if (view === ExecutorLimits.view) return renderExecutorsPage(registry, identity, telemetry);
  if (view === ReliabilityLimits.view) return renderReliabilityPage(registry, identity, telemetry);
  if (view === AdapterLimits.view) return renderAdaptersPage(registry, identity, telemetry);
  if (view === OrgLimits.view) return renderOrgsPage(registry, identity, telemetry);
  return null;
}

function splitComma(value: FormDataEntryValue | undefined): string[] {
  return String(value ?? TextSymbol.Empty)
    .split(DashboardControlValues.comma)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function uniqueForm(form: FormData): Record<string, FormDataEntryValue> {
  if (new Set([...form.keys()]).size !== [...form].length) throw new Error(ErrorCode.invalid);
  return Object.fromEntries(form);
}

export async function operationsSubmit(
  form: FormData,
  name: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string | null> {
  if (name === AdapterOperations.register)
    return submitAdapterRegister(form, registry, identity, telemetry);
  if (name === AdapterKitSettings.blueprintAction)
    return submitAdapterBlueprint(form, registry, identity, telemetry);
  if (name === AdapterOperations.rotateToken)
    return submitAdapterRevoke(form, registry, identity, telemetry);
  if (name === ExecutorOperations.register)
    return submitExecutorRegister(form, registry, identity, telemetry);
  if (name === ReliabilityOperations.jobReplay)
    return submitJobReplay(form, registry, identity, telemetry);
  if (name === OrgOperations.onboard) return submitOrgOnboard(form, registry, identity, telemetry);
  if (name === FederationOperations.join)
    return submitFederationJoin(form, registry, identity, telemetry);
  if (name === FederationOperations.sync)
    return submitFederationSync(form, registry, identity, telemetry);
  return null;
}

async function submitAdapterRegister(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, AdapterOperations.register),
    identity,
    {
      requestKey: input.requestKey,
      provider: input.provider,
      name: input.name,
      instanceUrl: input.instanceUrl,
      declaredVersion: input.declaredVersion,
      deliveryMode: input.deliveryMode,
      webhookSecret: input.webhookSecret,
      accessToken: input.accessToken,
      tokenExpiresAt: Date.now() + DashboardControlValues.tokenTtlMs,
      scopes: splitComma(input.scopes),
    },
    telemetry,
  );
  return AdapterLimits.href;
}

async function submitAdapterBlueprint(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const blueprint = AdapterBlueprints.find((entry) => entry.provider === String(input.provider));
  if (!blueprint) throw new Error(ErrorCode.invalid);
  const created = CatalogResultSchema.parse(
    await invoke(
      findOperation(registry, OperationName.create),
      identity,
      {
        requestKey: input.requestKey,
        content: {
          kind: CatalogKind.component,
          schemaVersion: 1,
          title: blueprint.title,
          instructions: blueprint.instructions,
          connection: {
            type: blueprint.connectionType,
            endpoint: String(input.endpoint || blueprint.defaultEndpoint),
            command: AdapterKitSettings.empty,
            args: [],
            language: AdapterKitSettings.empty,
            code: AdapterKitSettings.empty,
            timeoutMs: AdapterKitSettings.defaultTimeoutMs,
            concurrency: AdapterKitSettings.defaultConcurrency,
          },
          settings: [],
          routes: blueprint.routes.map((route) => ({ ...route })),
        },
      },
      telemetry,
    ),
  ).result;
  const destination = new URL(DashboardSettings.path, DashboardSettings.baseOrigin);
  destination.searchParams.set(DashboardSettings.kind, CatalogKind.component);
  destination.searchParams.set(DashboardSettings.id, created.id);
  return destination.pathname + destination.search;
}

async function submitAdapterRevoke(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, AdapterOperations.rotateToken),
    identity,
    {
      requestKey: input.requestKey,
      connectionId: input.connectionId,
      expectedRevision: Number(input.expectedRevision),
      revoked: input.revoke === DashboardControlValues.truth,
    },
    telemetry,
  );
  return AdapterLimits.href;
}

async function submitExecutorRegister(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, ExecutorOperations.register),
    identity,
    {
      requestKey: input.requestKey,
      name: input.name,
      backend: input.backend,
      capabilities: splitComma(input.capabilities),
      grants: splitComma(input.grants),
    },
    telemetry,
  );
  return ExecutorLimits.href;
}

async function submitJobReplay(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, ReliabilityOperations.jobReplay),
    identity,
    {
      requestKey: input.requestKey,
      jobId: input.jobId,
      expectedRevision: Number(input.expectedRevision),
      callerGrants: splitComma(input.callerGrants),
      succeed: true,
    },
    telemetry,
  );
  return ReliabilityLimits.href;
}

async function submitOrgOnboard(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, OrgOperations.onboard),
    identity,
    {
      requestKey: input.requestKey,
      name: input.name,
      kind: input.kind,
      ownerMemberId: identity.identityId,
      planKey: input.planKey,
      seatLimit: Number(input.seatLimit),
    },
    telemetry,
  );
  return OrgLimits.href;
}

async function submitFederationJoin(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, FederationOperations.join),
    identity,
    {
      requestKey: input.requestKey,
      orgId: input.orgId,
      name: input.name,
      mode: input.mode,
      isCoordinator: input.isCoordinator === DashboardControlValues.truth,
    },
    telemetry,
  );
  return OrgLimits.href;
}

async function submitFederationSync(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, FederationOperations.sync),
    identity,
    {
      requestKey: input.requestKey,
      nodeId: input.nodeId,
      title: input.title,
      visibility: input.visibility,
      coordinatorTerm: Number(input.coordinatorTerm),
    },
    telemetry,
  );
  return OrgLimits.href;
}

async function renderExecutorsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const data = ExecutorListResultSchema.parse(
    await invoke(findOperation(registry, ExecutorOperations.list), identity, {}, telemetry),
  ).result;
  const executors = data.executors
    .map((entry) =>
      executorCard(
        entry.name,
        entry.backend,
        entry.status,
        entry.capabilities.length,
        entry.grants.length,
      ),
    )
    .join(TextSymbol.Empty);
  const jobs = data.jobs
    .map((job) =>
      executorJobCard(
        job.title,
        job.state,
        job.fileClaims.length,
        job.commandEvidence.length,
        job.reviewValid,
      ),
    )
    .join(TextSymbol.Empty);
  return executorsPage(executors, jobs);
}

async function renderReliabilityPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const jobs = DeadLetterListOutputSchema.parse(
    await invoke(findOperation(registry, ReliabilityOperations.jobsList), identity, {}, telemetry),
  ).result;
  const rows = jobs
    .map((job) =>
      deadLetterCard(
        job.id,
        job.revision,
        job.title,
        job.state,
        job.effectKey,
        job.attempts,
        job.maxAttempts,
        job.lastError,
        job.requiredGrants,
      ),
    )
    .join(TextSymbol.Empty);
  return reliabilityPage(rows);
}

async function renderAdaptersPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const data = AdapterListOutputSchema.parse(
    await invoke(findOperation(registry, AdapterOperations.list), identity, {}, telemetry),
  ).result;
  const connections = data.connections
    .map((conn) =>
      adapterCard(
        conn.id,
        conn.revision,
        conn.name,
        conn.provider,
        conn.declaredVersion,
        conn.deliveryMode,
        conn.revoked,
        conn.scopes.length,
      ),
    )
    .join(TextSymbol.Empty);
  const events = data.events
    .map((event) =>
      adapterEventCard(event.provider, event.deliveryId, event.threadKey, event.externalActor),
    )
    .join(TextSymbol.Empty);
  const blueprints = AdapterBlueprints.map((entry) =>
    adapterBlueprintCard(
      entry.provider,
      entry.title,
      entry.declaredVersion,
      entry.instructions,
      entry.defaultEndpoint,
      entry.routes.length,
    ),
  ).join(TextSymbol.Empty);
  return adaptersPage(connections, events, blueprints);
}

async function renderOrgsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const data = OrgListResultSchema.parse(
    await invoke(findOperation(registry, OrgOperations.list), identity, {}, telemetry),
  ).result;
  const fed = FederationListResultSchema.parse(
    await invoke(findOperation(registry, FederationOperations.list), identity, {}, telemetry),
  ).result;
  const accounts = data.accounts
    .map((org) =>
      orgCard(
        org.name,
        org.kind,
        org.planKey,
        org.members.length,
        org.seatLimit,
        org.usageConsumed,
        org.budgetLimit,
        org.legalHold,
      ),
    )
    .join(TextSymbol.Empty);
  const catalog = data.catalog
    ? orgCatalogCard(
        data.catalog.productName,
        data.catalog.revision,
        data.catalog.services.length,
        data.catalog.plans.length,
      )
    : TextSymbol.Empty;
  const nodes = fed.nodes
    .map((node) =>
      federationNodeCard(
        node.id,
        node.name,
        node.orgId,
        node.mode,
        node.linkState,
        node.coordinatorTerm,
        node.isCoordinator,
      ),
    )
    .join(TextSymbol.Empty);
  const graph = fed.graph
    .map((entry) =>
      federationGraphCard(
        entry.title,
        entry.visibility,
        entry.originNodeId,
        entry.coordinatorTerm,
        entry.cursor,
        entry.retracted,
      ),
    )
    .join(TextSymbol.Empty);
  const orgOptions = data.accounts
    .map((org) => dashboardDatalistOption(org.id, org.name))
    .join(TextSymbol.Empty);
  const nodeOptions = fed.nodes
    .map((node) => dashboardDatalistOption(node.id, node.name))
    .join(TextSymbol.Empty);
  return orgsPage(accounts, catalog, nodes, graph, orgOptions, nodeOptions);
}
