import {
  AdapterLimits,
  AdapterOperations,
  ExecutorLimits,
  ExecutorOperations,
  OrgLimits,
  OrgOperations,
  ReliabilityLimits,
  ReliabilityOperations,
  TextSymbol,
} from "@titan/constants";
import {
  AdapterMessages,
  adapterCard,
  adapterEventCard,
  adaptersPage,
  deadLetterCard,
  ExecutorMessages,
  executorCard,
  executorJobCard,
  executorsPage,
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
  DeadLetterListOutputSchema,
  ExecutorListResultSchema,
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
        job.title,
        job.state,
        job.effectKey,
        job.attempts,
        job.maxAttempts,
        job.lastError,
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
  return adaptersPage(connections, events);
}

async function renderOrgsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const data = OrgListResultSchema.parse(
    await invoke(findOperation(registry, OrgOperations.list), identity, {}, telemetry),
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
  return orgsPage(accounts, catalog);
}
