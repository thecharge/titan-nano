import { createHash } from "node:crypto";
import {
  AutomationLimits,
  CampaignLimits,
  CampaignOperations,
  DashboardControlValues,
  DashboardSettings,
  ErrorCode,
  IngestionLimits,
  IngestionOperations,
  IngestionState,
  SpaceLimits,
  SpaceOperations,
  SpecLimits,
  SpecOperations,
  SteeringLimits,
  SteeringOperations,
  Text,
  TextSymbol,
} from "@titan/constants";
import {
  AutomationMessages,
  boardDetail,
  boardEntryRow,
  boardPage,
  boardRow,
  CampaignMessages,
  campaignActions,
  campaignDetail,
  campaignPage,
  campaignRow,
  DashboardMessages,
  dashboardLink,
  IngestionMessages,
  ingestionDetail,
  ingestionPage,
  ingestionRow,
  SpaceMessages,
  SpecMessages,
  SteeringMessages,
  specActions,
  specBacklogCard,
  specDetail,
  specPage,
  specRow,
  steeringDetail,
  steeringPage,
  steeringRow,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  BoardListResultSchema,
  BoardResultSchema,
  CampaignListResultSchema,
  CampaignResultSchema,
  type DashboardQuery,
  type Identity,
  IngestionListResultSchema,
  IngestionResultSchema,
  type OperationDefinition,
  SpecListResultSchema,
  SpecResultSchema,
  SpecTraceResultSchema,
  SteeringListResultSchema,
  SteeringResultSchema,
} from "@titan/types";
import { automationsDashboardPage, automationsDashboardSubmit } from "./dashboard-automations.ts";
import { operationsPage, operationsSubmit, operationsTitle } from "./dashboard-operations.ts";
import { findOperation, invoke } from "./registry.ts";

export function workspaceTitle(view: string): string | null {
  if (view === CampaignLimits.view) return CampaignMessages.title;
  if (view === SpecLimits.view) return SpecMessages.title;
  if (view === SpaceLimits.view) return SpaceMessages.title;
  if (view === IngestionLimits.view) return IngestionMessages.title;
  if (view === SteeringLimits.view) return SteeringMessages.title;
  if (view === AutomationLimits.view) return AutomationMessages.title;
  return operationsTitle(view);
}

export async function workspacePage(
  query: DashboardQuery,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string | null> {
  if (query.view === CampaignLimits.view)
    return campaignsPage(registry, identity, telemetry, query.id);
  if (query.view === SpecLimits.view) return specsPage(registry, identity, telemetry, query.id);
  if (query.view === SpaceLimits.view)
    return boardsPage(registry, identity, telemetry, query.id, query.after);
  if (query.view === IngestionLimits.view)
    return ingestionViewPage(registry, identity, telemetry, query.id);
  if (query.view === SteeringLimits.view)
    return steeringViewPage(registry, identity, telemetry, query.id);
  if (query.view === AutomationLimits.view)
    return automationsDashboardPage(registry, identity, telemetry, query.id, query.after);
  return operationsPage(query.view, registry, identity, telemetry);
}

export async function workspaceSubmit(
  form: FormData,
  name: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string | null> {
  if (name === CampaignOperations.create)
    return submitCampaignCreate(form, registry, identity, telemetry);
  if (name === CampaignOperations.approve)
    return submitCampaignApprove(form, registry, identity, telemetry);
  if (name === CampaignOperations.control)
    return submitCampaignControl(form, registry, identity, telemetry);
  if (name === SpecOperations.create) return submitSpecCreate(form, registry, identity, telemetry);
  if (name === SpecOperations.transition)
    return submitSpecTransition(form, registry, identity, telemetry);
  if (name === SpecOperations.backlogCreate)
    return submitBacklogCreate(form, registry, identity, telemetry);
  if (name === SpecOperations.backlogDispatch)
    return submitBacklogDispatch(form, registry, identity, telemetry);
  if (name === SpaceOperations.boardCreate)
    return submitBoardCreate(form, registry, identity, telemetry);
  if (name === SpaceOperations.boardUpdate)
    return submitBoardUpdate(form, registry, identity, telemetry);
  if (name === IngestionOperations.submit)
    return submitIngestionCreate(form, registry, identity, telemetry);
  if (name === SteeringOperations.open)
    return submitSteeringCreate(form, registry, identity, telemetry);
  const automation = await automationsDashboardSubmit(form, name, registry, identity, telemetry);
  if (automation !== null) return automation;
  return operationsSubmit(form, name, registry, identity, telemetry);
}

async function campaignsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
): Promise<string> {
  const records = CampaignListResultSchema.parse(
    await invoke(findOperation(registry, CampaignOperations.list), identity, {}, telemetry),
  ).result;
  const rows = records
    .map((entry) =>
      campaignRow(
        entry.title,
        CampaignLimits.href + CampaignLimits.idQuery + entry.id,
        entry.state,
        entry.briefRevision,
      ),
    )
    .join(TextSymbol.Empty);
  const selected = id
    ? CampaignResultSchema.parse(
        await invoke(findOperation(registry, CampaignOperations.read), identity, { id }, telemetry),
      ).result
    : null;
  const detail = selected
    ? campaignDetail(
        selected.title,
        selected.state,
        selected.briefRevision,
        selected.goal,
        [selected.budgetSpent, selected.budgetReserved, selected.budgetLimit].join(
          TextSymbol.Colon,
        ),
        campaignActions(selected.id, selected.state, selected.revision),
      )
    : TextSymbol.Empty;
  return campaignPage(rows, detail);
}

async function specsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
): Promise<string> {
  const records = SpecListResultSchema.parse(
    await invoke(findOperation(registry, SpecOperations.list), identity, {}, telemetry),
  ).result;
  const rows = records
    .map((entry) =>
      specRow(
        entry.title,
        SpecLimits.href + SpecLimits.idQuery + entry.id,
        entry.state,
        entry.revision,
      ),
    )
    .join(TextSymbol.Empty);
  const trace = id
    ? SpecTraceResultSchema.parse(
        await invoke(findOperation(registry, SpecOperations.trace), identity, { id }, telemetry),
      ).result
    : null;
  const backlogHtml = trace
    ? trace.backlog
        .map((item) =>
          specBacklogCard(trace.spec.id, item.id, item.title, item.state, item.rank, item.revision),
        )
        .join(TextSymbol.Empty)
    : TextSymbol.Empty;
  const detail = trace
    ? specDetail(
        trace.spec.title,
        trace.spec.state,
        trace.spec.revision,
        trace.spec.summary,
        [trace.backlog.length, trace.releases.length, trace.incidents.length].join(
          TextSymbol.Colon,
        ),
        specActions(trace.spec.id, trace.spec.state, trace.spec.revision, backlogHtml),
      )
    : TextSymbol.Empty;
  return specPage(rows, detail);
}

async function boardsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
  after?: string,
): Promise<string> {
  const records = BoardListResultSchema.parse(
    await invoke(
      findOperation(registry, SpaceOperations.boardList),
      identity,
      { after: after ?? null, limit: DashboardSettings.page },
      telemetry,
    ),
  ).result;
  const rows = records
    .map((entry) =>
      boardRow(
        entry.title,
        SpaceLimits.href + SpaceLimits.idQuery + entry.id,
        entry.revision,
        entry.entries.length,
      ),
    )
    .join(TextSymbol.Empty);
  const last = records.at(-1);
  const next =
    last && records.length === DashboardSettings.page
      ? dashboardLink(
          DashboardMessages.next,
          SpaceLimits.href + DashboardSettings.afterQuery + last.id,
        )
      : TextSymbol.Empty;
  const selected = id
    ? BoardResultSchema.parse(
        await invoke(
          findOperation(registry, SpaceOperations.boardRead),
          identity,
          { id },
          telemetry,
        ),
      ).result
    : null;
  const detail = selected
    ? boardDetail(
        selected.id,
        selected.title,
        selected.revision,
        selected.entries
          .map((entry) =>
            boardEntryRow(
              entry.kind,
              entry.authorId,
              entry.authorRole,
              entry.content,
              entry.personaLabel,
            ),
          )
          .join(TextSymbol.Empty),
      )
    : TextSymbol.Empty;
  return boardPage(rows, detail, next);
}

async function submitBoardUpdate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const personaLabel = String(input.personaLabel ?? TextSymbol.Empty).trim() || null;
  await invoke(
    findOperation(registry, SpaceOperations.boardUpdate),
    identity,
    {
      requestKey: input.requestKey,
      id: input.id,
      expectedRevision: Number(input.expectedRevision),
      kind: input.kind,
      personaLabel,
      content: input.content,
    },
    telemetry,
  );
  return SpaceLimits.href + SpaceLimits.idQuery + String(input.id);
}

function uniqueForm(form: FormData): Record<string, FormDataEntryValue> {
  if (new Set([...form.keys()]).size !== [...form].length) throw new Error(ErrorCode.invalid);
  return Object.fromEntries(form);
}

function splitLines(value: FormDataEntryValue | undefined): string[] {
  return String(value ?? TextSymbol.Empty)
    .split(TextSymbol.Newline)
    .map((line) => line.trim())
    .filter(Boolean);
}

async function submitCampaignCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const record = CampaignResultSchema.parse(
    await invoke(
      findOperation(registry, CampaignOperations.create),
      identity,
      {
        requestKey: input.requestKey,
        title: input.title,
        repository: input.repository,
        goal: input.goal,
        acceptanceRules: splitLines(input.acceptanceRules),
        budgetLimit: Number(input.budgetLimit),
      },
      telemetry,
    ),
  ).result;
  return CampaignLimits.href + CampaignLimits.idQuery + record.id;
}

async function submitCampaignApprove(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, CampaignOperations.approve),
    identity,
    {
      requestKey: input.requestKey,
      id: input.id,
      expectedRevision: Number(input.expectedRevision),
    },
    telemetry,
  );
  return CampaignLimits.href + CampaignLimits.idQuery + String(input.id);
}

async function submitCampaignControl(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, CampaignOperations.control),
    identity,
    {
      requestKey: input.requestKey,
      id: input.id,
      expectedRevision: Number(input.expectedRevision),
      action: input.action,
    },
    telemetry,
  );
  return CampaignLimits.href + CampaignLimits.idQuery + String(input.id);
}

async function submitSpecCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const record = SpecResultSchema.parse(
    await invoke(
      findOperation(registry, SpecOperations.create),
      identity,
      {
        requestKey: input.requestKey,
        title: input.title,
        summary: input.summary,
        acceptanceCriteria: splitLines(input.acceptanceCriteria),
      },
      telemetry,
    ),
  ).result;
  return SpecLimits.href + SpecLimits.idQuery + record.id;
}

async function submitSpecTransition(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, SpecOperations.transition),
    identity,
    {
      requestKey: input.requestKey,
      id: input.id,
      expectedRevision: Number(input.expectedRevision),
      action: input.action,
    },
    telemetry,
  );
  return SpecLimits.href + SpecLimits.idQuery + String(input.id);
}

async function submitBacklogCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, SpecOperations.backlogCreate),
    identity,
    {
      requestKey: input.requestKey,
      specId: input.specId,
      title: input.title,
      rank: Number(input.rank),
      rationale: input.rationale,
    },
    telemetry,
  );
  return SpecLimits.href + SpecLimits.idQuery + String(input.specId);
}

async function submitBacklogDispatch(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, SpecOperations.backlogDispatch),
    identity,
    {
      requestKey: input.requestKey,
      id: input.id,
      expectedRevision: Number(input.expectedRevision),
      complete: input.complete === DashboardControlValues.truth,
    },
    telemetry,
  );
  return SpecLimits.href + SpecLimits.idQuery + String(input.specId);
}

async function submitBoardCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const record = BoardResultSchema.parse(
    await invoke(
      findOperation(registry, SpaceOperations.boardCreate),
      identity,
      { requestKey: input.requestKey, title: input.title },
      telemetry,
    ),
  ).result;
  return SpaceLimits.href + SpaceLimits.idQuery + record.id;
}

async function ingestionViewPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
): Promise<string> {
  const records = IngestionListResultSchema.parse(
    await invoke(findOperation(registry, IngestionOperations.list), identity, {}, telemetry),
  ).result;
  const rows = records
    .map((entry) =>
      ingestionRow(
        entry.claim,
        IngestionLimits.href + IngestionLimits.idQuery + entry.id,
        entry.state,
        entry.revision,
      ),
    )
    .join(TextSymbol.Empty);
  const selected = id
    ? IngestionResultSchema.parse(
        await invoke(
          findOperation(registry, IngestionOperations.read),
          identity,
          { id },
          telemetry,
        ),
      ).result
    : null;
  const detail = selected
    ? ingestionDetail(
        selected.claim,
        selected.state,
        selected.coveragePassed,
        selected.sources.length,
      )
    : TextSymbol.Empty;
  return ingestionPage(rows, detail);
}

async function steeringViewPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
): Promise<string> {
  const records = SteeringListResultSchema.parse(
    await invoke(findOperation(registry, SteeringOperations.list), identity, {}, telemetry),
  ).result;
  const rows = records
    .map((entry) =>
      steeringRow(
        entry.title,
        SteeringLimits.href + SteeringLimits.idQuery + entry.id,
        entry.agreementRevision,
        entry.directives.length,
      ),
    )
    .join(TextSymbol.Empty);
  const selected = id
    ? SteeringResultSchema.parse(
        await invoke(
          findOperation(registry, SteeringOperations.inspect),
          identity,
          { id },
          telemetry,
        ),
      ).result
    : null;
  const detail = selected
    ? steeringDetail(
        selected.title,
        selected.agreementRevision,
        selected.objective,
        selected.approvalsStale || selected.uncertainEffects
          ? IngestionState.stale
          : IngestionState.trusted,
        selected.directives.length,
      )
    : TextSymbol.Empty;
  return steeringPage(rows, detail);
}

async function submitIngestionCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const excerpt = String(input.excerpt ?? TextSymbol.Empty);
  const record = IngestionResultSchema.parse(
    await invoke(
      findOperation(registry, IngestionOperations.submit),
      identity,
      {
        requestKey: input.requestKey,
        claim: input.claim,
        extractorVersion: IngestionLimits.view,
        sources: [
          {
            id: crypto.randomUUID(),
            origin: input.origin,
            sourceDigest: createHash(Text.sha256).update(excerpt).digest(Text.hex),
            excerpt,
          },
        ],
      },
      telemetry,
    ),
  ).result;
  return IngestionLimits.href + IngestionLimits.idQuery + record.id;
}

async function submitSteeringCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const record = SteeringResultSchema.parse(
    await invoke(
      findOperation(registry, SteeringOperations.open),
      identity,
      {
        requestKey: input.requestKey,
        title: input.title,
        objective: input.objective,
        planSteps: splitLines(input.planSteps),
      },
      telemetry,
    ),
  ).result;
  return SteeringLimits.href + SteeringLimits.idQuery + record.id;
}
