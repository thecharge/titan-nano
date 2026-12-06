import {
  AutomationActionKind,
  AutomationLimits,
  AutomationOperations,
  DashboardControlValues,
  DashboardSettings,
  ErrorCode,
  OperationName,
  ScheduleKind,
  TextSymbol,
} from "@titan/constants";
import {
  automationDetail,
  automationPage,
  automationRow,
  automationRunCard,
  automationScheduleCard,
  DashboardMessages,
  dashboardDatalistOption,
  dashboardLink,
  escapeDashboard,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  AutomationListResultSchema,
  AutomationResultSchema,
  AutomationRunsListResultSchema,
  CatalogListResultSchema,
  type Identity,
  type OperationDefinition,
  ScheduleListResultSchema,
  SchedulePreviewResultSchema,
  type ScheduleRecord,
} from "@titan/types";
import { findOperation, invoke } from "./registry.ts";

function uniqueForm(form: FormData): Record<string, FormDataEntryValue> {
  if (new Set([...form.keys()]).size !== [...form].length) throw new Error(ErrorCode.invalid);
  return Object.fromEntries(form);
}

function splitComma(value: FormDataEntryValue | undefined): string[] {
  return String(value ?? TextSymbol.Empty)
    .split(DashboardControlValues.comma)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

async function schedulePreviewMarkup(
  schedule: ScheduleRecord,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const preview = SchedulePreviewResultSchema.parse(
    await invoke(
      findOperation(registry, AutomationOperations.schedulePreview),
      identity,
      {
        kind: schedule.kind,
        expression: schedule.expression,
        intervalSeconds: schedule.intervalSeconds,
        runAt: schedule.runAt,
        timeZone: schedule.timeZone,
        dstPolicy: schedule.dstPolicy,
        fromUtc: new Date().toISOString(),
        count: DashboardControlValues.previewCount,
      },
      telemetry,
    ),
  ).result;
  const summary = preview.occurrences
    .map((entry) => entry.localTime + DashboardControlValues.arrow + entry.utcTime)
    .join(DashboardControlValues.previewSeparator);
  return (
    DashboardControlValues.previewOpen +
    DashboardControlValues.previewPrefix +
    escapeDashboard(summary) +
    DashboardControlValues.previewClose
  );
}

export async function automationsDashboardPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
  after?: string,
): Promise<string> {
  const page = AutomationListResultSchema.parse(
    await invoke(
      findOperation(registry, AutomationOperations.list),
      identity,
      { after: after ?? null, limit: DashboardSettings.page },
      telemetry,
    ),
  ).result;
  const rows = page
    .map((entry) =>
      automationRow(
        entry.title,
        AutomationLimits.href + AutomationLimits.idQuery + entry.id,
        entry.enabled,
        entry.revision,
        entry.activeRevision,
        entry.actionKind,
      ),
    )
    .join(TextSymbol.Empty);
  const last = page.at(-1);
  const next =
    last && page.length === DashboardSettings.page
      ? dashboardLink(
          DashboardMessages.next,
          AutomationLimits.href + DashboardSettings.afterQuery + last.id,
        )
      : TextSymbol.Empty;
  if (!id) {
    const catalog = CatalogListResultSchema.parse(
      await invoke(
        findOperation(registry, OperationName.list),
        identity,
        { limit: DashboardSettings.page },
        telemetry,
      ),
    ).result;
    const targetOptions = catalog
      .map((item) =>
        dashboardDatalistOption(
          item.id,
          item.content.title + DashboardControlValues.previewSeparator + item.content.kind,
        ),
      )
      .join(TextSymbol.Empty);
    return automationPage(rows, TextSymbol.Empty, next, targetOptions);
  }
  const selected = AutomationResultSchema.parse(
    await invoke(findOperation(registry, AutomationOperations.read), identity, { id }, telemetry),
  ).result;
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
  const scheduleCards: string[] = [];
  for (const schedule of schedules) {
    const spec =
      schedule.expression ??
      (schedule.intervalSeconds !== null
        ? String(schedule.intervalSeconds)
        : (schedule.runAt ?? DashboardControlValues.cronEmpty));
    const preview = await schedulePreviewMarkup(schedule, registry, identity, telemetry);
    scheduleCards.push(
      automationScheduleCard(
        schedule.id,
        selected.id,
        schedule.title,
        schedule.kind,
        spec,
        schedule.timeZone,
        schedule.enabled,
        schedule.revision,
        schedule.ownerGeneration,
        preview,
      ),
    );
  }
  const runCards = runs
    .map((run) =>
      automationRunCard(
        run.id,
        run.state,
        run.triggerSource,
        run.attempts.length,
        run.output,
        run.attempts.at(-1)?.error ?? null,
      ),
    )
    .join(TextSymbol.Empty);
  return automationPage(
    rows,
    automationDetail(
      selected.id,
      selected.title,
      selected.purpose,
      selected.actionKind,
      selected.targetId,
      selected.enabled,
      selected.revision,
      selected.activeRevision,
      scheduleCards.join(TextSymbol.Empty),
      runCards,
    ),
    next,
  );
}

export async function automationsDashboardSubmit(
  form: FormData,
  name: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string | null> {
  if (name === AutomationOperations.create)
    return submitCreate(form, registry, identity, telemetry);
  if (name === AutomationOperations.activate)
    return submitActivate(form, registry, identity, telemetry);
  if (name === AutomationOperations.scheduleCreate)
    return submitScheduleCreate(form, registry, identity, telemetry);
  if (name === AutomationOperations.scheduleControl)
    return submitScheduleControl(form, registry, identity, telemetry);
  if (name === AutomationOperations.admitDue)
    return submitAdmitDue(form, registry, identity, telemetry);
  if (name === AutomationOperations.signal)
    return submitSignal(form, registry, identity, telemetry);
  if (name === AutomationOperations.emulate)
    return submitEmulate(form, registry, identity, telemetry);
  return null;
}

async function submitCreate(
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
        actionKind: input.actionKind ?? AutomationActionKind.script,
        targetId: input.targetId,
        grants: splitComma(input.grants),
      },
      telemetry,
    ),
  ).result;
  return AutomationLimits.href + AutomationLimits.idQuery + record.id;
}

async function submitActivate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, AutomationOperations.activate),
    identity,
    {
      requestKey: input.requestKey,
      id: input.id,
      expectedRevision: Number(input.expectedRevision),
      approveRevision: Number(input.approveRevision),
      enable: input.enable === DashboardControlValues.truth,
    },
    telemetry,
  );
  return AutomationLimits.href + AutomationLimits.idQuery + String(input.id);
}

async function submitScheduleCreate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  const kind = String(input.kind);
  const expression = String(input.expression ?? TextSymbol.Empty).trim() || null;
  const intervalRaw = String(input.intervalSeconds ?? TextSymbol.Empty).trim();
  const intervalSeconds = intervalRaw ? Number(intervalRaw) : null;
  await invoke(
    findOperation(registry, AutomationOperations.scheduleCreate),
    identity,
    {
      requestKey: input.requestKey,
      automationId: input.automationId,
      title: input.title,
      kind,
      expression: kind === ScheduleKind.cron ? expression : null,
      intervalSeconds: kind === ScheduleKind.interval ? intervalSeconds : null,
      runAt: kind === ScheduleKind.once ? expression : null,
      timeZone: input.timeZone,
    },
    telemetry,
  );
  return AutomationLimits.href + AutomationLimits.idQuery + String(input.automationId);
}

async function submitScheduleControl(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, AutomationOperations.scheduleControl),
    identity,
    {
      requestKey: input.requestKey,
      id: input.id,
      expectedRevision: Number(input.expectedRevision),
      enabled: input.enabled === DashboardControlValues.truth,
    },
    telemetry,
  );
  return AutomationLimits.href + AutomationLimits.idQuery + String(input.automationId);
}

async function submitAdmitDue(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, AutomationOperations.admitDue),
    identity,
    {
      requestKey: input.requestKey,
      scheduleId: input.scheduleId,
      ownerGeneration: Number(input.ownerGeneration),
      nowUtc: new Date().toISOString(),
    },
    telemetry,
  );
  return AutomationLimits.href + AutomationLimits.idQuery + String(input.automationId);
}

async function submitSignal(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, AutomationOperations.signal),
    identity,
    {
      automationId: input.automationId,
      source: input.source,
      eventKey: input.eventKey,
      payload: String(input.payload ?? TextSymbol.Empty),
    },
    telemetry,
  );
  return AutomationLimits.href + AutomationLimits.idQuery + String(input.automationId);
}

async function submitEmulate(
  form: FormData,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  const input = uniqueForm(form);
  await invoke(
    findOperation(registry, AutomationOperations.emulate),
    identity,
    {
      automationId: input.automationId,
      mode: input.mode,
      fromUtc: new Date().toISOString(),
    },
    telemetry,
  );
  return AutomationLimits.href + AutomationLimits.idQuery + String(input.automationId);
}
