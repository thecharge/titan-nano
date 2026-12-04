import {
  CatalogKind,
  DashboardSettings,
  ErrorCode,
  OperationName,
  RunField,
  RunLimits,
  RunOperations,
  RunState,
  StepState,
  TextSymbol,
} from "@titan/constants";
import {
  dashboardLink,
  dashboardPreview,
  RunMessages,
  runAction,
  runClaimFields,
  runFinishFields,
  runHidden,
  runOption,
  runPage,
  runPanel,
  runRenewFields,
  runRow,
  runTask,
} from "@titan/messages";
import type { Telemetry } from "@titan/telemetry";
import {
  CatalogListResultSchema,
  type Identity,
  type OperationDefinition,
  RunListResultSchema,
  type RunRecord,
  RunResultSchema,
  type RunStep,
} from "@titan/types";
import { invoke } from "./registry.ts";

function find(registry: readonly OperationDefinition[], name: string): OperationDefinition {
  const found = registry.find((entry) => entry.name === name);
  if (!found) throw new Error(ErrorCode.missing);
  return found;
}
export async function runsPage(
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
  id?: string,
  after?: string,
): Promise<string> {
  const records = RunListResultSchema.parse(
    await invoke(find(registry, RunOperations.list), identity, { after }, telemetry),
  ).result;
  const workflows = CatalogListResultSchema.parse(
    await invoke(
      find(registry, OperationName.list),
      identity,
      { kind: CatalogKind.workflow },
      telemetry,
    ),
  ).result;
  const rows = records
    .map((record) =>
      runRow(
        record.workflow.content.title,
        RunLimits.href + RunField.idQuery + record.id,
        record.state,
      ),
    )
    .join(TextSymbol.Empty);
  const record = id
    ? RunResultSchema.parse(
        await invoke(find(registry, RunOperations.read), identity, { id }, telemetry),
      ).result
    : null;
  const detail = record
    ? runPanel(
        record.workflow.content.title,
        record.state,
        record.brief,
        record.steps.map((step) => task(record, step, identity)).join(TextSymbol.Empty),
        JSON.stringify(record.history, null, DashboardSettings.indent),
        active(record) && record.ownerId === identity.identityId
          ? runAction(RunOperations.cancel, RunMessages.cancelLabel, fields(record))
          : TextSymbol.Empty,
        dashboardPreview(JSON.stringify(record.workflow.content)),
      )
    : TextSymbol.Empty;
  const last = records.at(-1);
  const next =
    last && records.length === DashboardSettings.page
      ? dashboardLink(RunMessages.next, RunLimits.href + RunField.afterQuery + last.id)
      : TextSymbol.Empty;
  return runPage(
    rows,
    detail,
    workflows
      .map((workflow) => runOption(workflow.id, workflow.revision, workflow.content.title))
      .join(TextSymbol.Empty),
    next,
  );
}
function active(record: RunRecord): boolean {
  return record.state === RunState.queued || record.state === RunState.running;
}
function fields(record: RunRecord): string {
  return (
    runHidden(RunField.id, record.id) +
    runHidden(RunField.revision, record.revision) +
    runHidden(RunField.requestKey, crypto.randomUUID())
  );
}
function task(record: RunRecord, step: RunStep, identity: Identity): string {
  const guard = fields(record) + runHidden(RunField.step, step.key);
  let actions: string = TextSymbol.Empty;
  const ready = step.after.every((key) =>
    record.steps.some((entry) => entry.key === key && entry.state === StepState.reported),
  );
  const expired = step.state === StepState.running && (step.expiresAt ?? 0) <= Date.now();
  if (active(record) && ready && (step.state === StepState.queued || expired))
    actions = runAction(
      RunOperations.claim,
      RunMessages.claimLabel,
      guard + runClaimFields(crypto.randomUUID()),
    );
  if (
    active(record) &&
    step.state === StepState.running &&
    !expired &&
    step.actorId === identity.identityId
  )
    actions =
      runAction(
        RunOperations.finish,
        RunMessages.finishLabel,
        guard +
          runHidden(RunField.sessionId, step.sessionId ?? TextSymbol.Empty) +
          runHidden(RunField.token, step.token ?? TextSymbol.Empty) +
          runFinishFields,
      ) +
      runAction(
        RunOperations.renew,
        RunMessages.renewLabel,
        guard +
          runHidden(RunField.sessionId, step.sessionId ?? TextSymbol.Empty) +
          runHidden(RunField.token, step.token ?? TextSymbol.Empty) +
          runRenewFields,
      );
  return runTask(
    step.key,
    step.skill.content.title,
    step.persona?.content.title ?? RunMessages.noPersona,
    expired ? RunMessages.expired : step.state,
    step.attempts,
    [step.actorId, step.harness, step.sessionId].filter(Boolean).join(RunField.separator),
    step.expiresAt ? new Date(step.expiresAt).toISOString() : RunMessages.noClaim,
    step.output ?? TextSymbol.Empty,
    actions,
    dashboardPreview(JSON.stringify(step.skill.content)) +
      (step.persona ? dashboardPreview(JSON.stringify(step.persona.content)) : TextSymbol.Empty),
  );
}
export async function runsSubmit(
  form: FormData,
  name: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (new Set([...form.keys()]).size !== [...form].length) throw new Error(ErrorCode.invalid);
  const input = Object.fromEntries(form);
  let payload: unknown = input;
  if (name === RunOperations.start)
    payload = {
      ...input,
      workflow: JSON.parse(String(input.workflow)),
      participants: String(input.participants ?? TextSymbol.Empty)
        .split(RunField.split)
        .filter(Boolean),
    };
  if (name !== RunOperations.start)
    payload = {
      ...input,
      expectedRevision: Number(input.expectedRevision),
      ...(name === RunOperations.claim || name === RunOperations.renew
        ? { leaseSeconds: Number(input.leaseSeconds) }
        : {}),
      ...(name === RunOperations.finish ? { success: input.success === RunField.truth } : {}),
    };
  const record = RunResultSchema.parse(
    await invoke(find(registry, name), identity, payload, telemetry),
  ).result;
  return RunLimits.href + RunField.idQuery + record.id;
}
