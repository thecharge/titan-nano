import { createHash } from "node:crypto";
import {
  AutomationActionKind,
  AutomationLimits,
  AutomationOperations,
  CampaignLimits,
  CampaignOperations,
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
  automationDetail,
  automationPage,
  automationRow,
  boardDetail,
  boardEntryRow,
  boardPage,
  boardRow,
  CampaignMessages,
  campaignDetail,
  campaignPage,
  campaignRow,
  IngestionMessages,
  ingestionDetail,
  ingestionPage,
  ingestionRow,
  SpaceMessages,
  SpecMessages,
  SteeringMessages,
  specDetail,
  specPage,
  specRow,
  steeringDetail,
  steeringPage,
  steeringRow,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  AutomationListResultSchema,
  AutomationResultSchema,
  AutomationRunsListResultSchema,
  BoardListResultSchema,
  BoardResultSchema,
  CampaignListResultSchema,
  CampaignResultSchema,
  type DashboardQuery,
  type Identity,
  IngestionListResultSchema,
  IngestionResultSchema,
  type OperationDefinition,
  ScheduleListResultSchema,
  SpecListResultSchema,
  SpecResultSchema,
  SpecTraceResultSchema,
  SteeringListResultSchema,
  SteeringResultSchema,
} from "@titan/types";
import { operationsPage, operationsTitle } from "./dashboard-operations.ts";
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
  if (query.view === SpaceLimits.view) return boardsPage(registry, identity, telemetry, query.id);
  if (query.view === IngestionLimits.view)
    return ingestionViewPage(registry, identity, telemetry, query.id);
  if (query.view === SteeringLimits.view)
    return steeringViewPage(registry, identity, telemetry, query.id);
  if (query.view === AutomationLimits.view)
    return automationsViewPage(registry, identity, telemetry, query.id);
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
  if (name === SpecOperations.create) return submitSpecCreate(form, registry, identity, telemetry);
  if (name === SpaceOperations.boardCreate)
    return submitBoardCreate(form, registry, identity, telemetry);
  if (name === IngestionOperations.submit)
    return submitIngestionCreate(form, registry, identity, telemetry);
  if (name === SteeringOperations.open)
    return submitSteeringCreate(form, registry, identity, telemetry);
  if (name === AutomationOperations.create)
    return submitAutomationCreate(form, registry, identity, telemetry);
  return null;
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
        TextSymbol.Empty,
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
  const detail = trace
    ? specDetail(
        trace.spec.title,
        trace.spec.state,
        trace.spec.revision,
        trace.spec.summary,
        [trace.backlog.length, trace.releases.length, trace.incidents.length].join(
          TextSymbol.Colon,
        ),
        TextSymbol.Empty,
      )
    : TextSymbol.Empty;
  return specPage(rows, detail);
}

async function boardsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
): Promise<string> {
  const records = BoardListResultSchema.parse(
    await invoke(findOperation(registry, SpaceOperations.boardList), identity, {}, telemetry),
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
        TextSymbol.Empty,
      )
    : TextSymbol.Empty;
  return boardPage(rows, detail);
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

async function automationsViewPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
): Promise<string> {
  const records = AutomationListResultSchema.parse(
    await invoke(findOperation(registry, AutomationOperations.list), identity, {}, telemetry),
  ).result;
  const rows = records
    .map((entry) =>
      automationRow(
        entry.title,
        AutomationLimits.href + AutomationLimits.idQuery + entry.id,
        entry.enabled,
        entry.revision,
        entry.activeRevision,
      ),
    )
    .join(TextSymbol.Empty);
  const selected = id
    ? AutomationResultSchema.parse(
        await invoke(
          findOperation(registry, AutomationOperations.read),
          identity,
          { id },
          telemetry,
        ),
      ).result
    : null;
  if (!selected) return automationPage(rows, TextSymbol.Empty);
  const schedules = ScheduleListResultSchema.parse(
    await invoke(
      findOperation(registry, AutomationOperations.scheduleList),
      identity,
      { automationId: selected.id },
      telemetry,
    ),
  ).result;
  const runs = AutomationRunsListResultSchema.parse(
    await invoke(
      findOperation(registry, AutomationOperations.runsList),
      identity,
      { automationId: selected.id },
      telemetry,
    ),
  ).result;
  return automationPage(
    rows,
    automationDetail(
      selected.title,
      selected.purpose,
      selected.enabled,
      selected.revision,
      selected.activeRevision,
      schedules.length,
      runs.length,
    ),
  );
}

async function submitAutomationCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const record = AutomationResultSchema.parse(
    await invoke(
      findOperation(registry, AutomationOperations.create),
      identity,
      {
        requestKey: input.requestKey,
        title: input.title,
        purpose: input.purpose,
        actionKind: AutomationActionKind.script,
        targetId: input.targetId,
      },
      telemetry,
    ),
  ).result;
  return AutomationLimits.href + AutomationLimits.idQuery + record.id;
}
