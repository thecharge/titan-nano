import {
  CatalogKind,
  ChallengeableStepStates,
  DashboardSettings,
  ErrorCode,
  HelperRequestState,
  OperationName,
  RevisableStepStates,
  RunField,
  RunLimits,
  RunOperations,
  RunState,
  StepState,
  TextSymbol,
  WorkflowStepKind,
} from "@titan/constants";
import {
  dashboardLink,
  dashboardPreview,
  RunMessages,
  runAcceptFields,
  runAction,
  runAnswerFields,
  runArbitrateFields,
  runAuditEntry,
  runChallengeFields,
  runChallengeSummary,
  runClaimFields,
  runDeliverySummary,
  runFinishFields,
  runHidden,
  runOption,
  runPage,
  runPanel,
  runRenewFields,
  runRequestFields,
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
  RunStoppedResultSchema,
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
  const page = RunListResultSchema.parse(
    await invoke(
      find(registry, RunOperations.list),
      identity,
      { after, limit: DashboardSettings.page + 1 },
      telemetry,
    ),
  ).result;
  const records = page.slice(0, DashboardSettings.page);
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
        record.history
          .map(({ action, time, revision, actorId, step, attempt }) =>
            runAuditEntry(action, time, revision, actorId, step, attempt),
          )
          .join(TextSymbol.Empty),
        runFooter(record, identity),
        dashboardPreview(JSON.stringify(record.workflow.content)),
      )
    : TextSymbol.Empty;
  const last = records.at(-1);
  const next =
    last && page.length > DashboardSettings.page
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
function hasAutomatedSteps(record: RunRecord): boolean {
  if (record.workflow.content.kind !== CatalogKind.workflow) return false;
  return record.workflow.content.steps.some(
    (step) =>
      step.stepKind === WorkflowStepKind.component ||
      step.stepKind === WorkflowStepKind.script ||
      step.stepKind === WorkflowStepKind.template,
  );
}
function runFooter(record: RunRecord, identity: Identity): string {
  const parts: string[] = [];
  if (record.deliveryPacket)
    parts.push(
      runDeliverySummary(
        record.deliveryPacket.publicationState,
        record.deliveryPacket.challengeCount,
      ),
    );
  if (active(record) && hasAutomatedSteps(record))
    parts.push(
      runAction(
        RunOperations.executeChain,
        RunMessages.executeChainLabel,
        runHidden(RunField.id, record.id) + runHidden(RunField.requestKey, crypto.randomUUID()),
      ),
    );
  if (
    active(record) &&
    record.ownerId === identity.identityId &&
    record.steps.every((step) => step.state === StepState.accepted)
  )
    parts.push(
      runAction(
        RunOperations.arbitrate,
        RunMessages.acceptRunLabel,
        fields(record) + runAcceptFields,
      ),
    );
  if (active(record) && record.ownerId === identity.identityId)
    parts.push(runAction(RunOperations.cancel, RunMessages.cancelLabel, fields(record)));
  return parts.join(TextSymbol.Empty);
}
function stepDependenciesReady(record: RunRecord, step: RunStep): boolean {
  return step.after.every((key) =>
    record.steps.some(
      (entry) =>
        entry.key === key &&
        (entry.state === StepState.accepted ||
          (!entry.requireChallenge && entry.state === StepState.reported)),
    ),
  );
}
function stepChallengeActions(
  record: RunRecord,
  step: RunStep,
  identity: Identity,
  guard: string,
): string {
  const actions: string[] = [];
  const independent =
    step.actorId !== identity.identityId && !(step.builders ?? []).includes(identity.identityId);
  if (
    step.candidateDigest &&
    independent &&
    ChallengeableStepStates.some((state) => state === step.state)
  )
    actions.push(
      runAction(
        RunOperations.challenge,
        RunMessages.challengeLabel,
        guard + runHidden(RunField.candidateDigest, step.candidateDigest) + runChallengeFields,
      ),
    );
  if (
    record.ownerId === identity.identityId &&
    RevisableStepStates.some((state) => state === step.state)
  )
    actions.push(
      runAction(RunOperations.arbitrate, RunMessages.arbitrateLabel, guard + runArbitrateFields),
    );
  const open = (step.requests ?? []).find(
    (entry) =>
      entry.status === HelperRequestState.open && entry.responderId === identity.identityId,
  );
  if (step.state === StepState.waiting && open)
    actions.push(
      runAction(
        RunOperations.answer,
        RunMessages.answerLabel,
        guard + runHidden(RunField.requestId, open.id) + runAnswerFields,
      ),
    );
  return actions.join(TextSymbol.Empty);
}
function stepClaimActions(
  record: RunRecord,
  step: RunStep,
  identity: Identity,
  guard: string,
  expired: boolean,
): string {
  if (!active(record)) return TextSymbol.Empty;
  if (
    stepDependenciesReady(record, step) &&
    (step.state === StepState.queued || step.state === StepState.revising || expired)
  )
    return runAction(
      RunOperations.claim,
      RunMessages.claimLabel,
      guard + runClaimFields(crypto.randomUUID()),
    );
  if (step.state !== StepState.running || expired || step.actorId !== identity.identityId)
    return TextSymbol.Empty;
  const owned =
    guard +
    runHidden(RunField.sessionId, step.sessionId ?? TextSymbol.Empty) +
    runHidden(RunField.token, step.token ?? TextSymbol.Empty);
  return (
    runAction(RunOperations.finish, RunMessages.finishLabel, owned + runFinishFields) +
    runAction(RunOperations.renew, RunMessages.renewLabel, owned + runRenewFields) +
    runAction(RunOperations.request, RunMessages.requestLabel, owned + runRequestFields)
  );
}
function task(record: RunRecord, step: RunStep, identity: Identity): string {
  const guard = fields(record) + runHidden(RunField.step, step.key);
  const expired = step.state === StepState.running && (step.expiresAt ?? 0) <= Date.now();
  const actions = stepClaimActions(record, step, identity, guard, expired);
  const openRequests = (step.requests ?? []).filter(
    (entry) => entry.status === HelperRequestState.open,
  ).length;
  return runTask(
    step.key,
    step.skill.content.title,
    step.persona?.content.title ?? RunMessages.noPersona,
    expired ? RunMessages.expired : step.state,
    step.attempts,
    [step.actorId, step.harness, step.sessionId].filter(Boolean).join(RunField.separator),
    step.expiresAt ? new Date(step.expiresAt).toISOString() : RunMessages.noClaim,
    step.output ?? TextSymbol.Empty,
    actions + stepChallengeActions(record, step, identity, guard),
    runChallengeSummary(step.candidateDigest ?? null, step.challenges?.length ?? 0, openRequests) +
      dashboardPreview(JSON.stringify(step.skill.content)) +
      (step.persona ? dashboardPreview(JSON.stringify(step.persona.content)) : TextSymbol.Empty),
  );
}
function runSubmissionPayload(name: string, input: Record<string, FormDataEntryValue>): unknown {
  if (name === RunOperations.start)
    return {
      ...input,
      workflow: JSON.parse(String(input.workflow)),
      participants: String(input.participants ?? TextSymbol.Empty)
        .split(RunField.split)
        .filter(Boolean),
    };
  if (name === RunOperations.stop || name === RunOperations.executeChain) return input;
  const base = { ...input, expectedRevision: Number(input.expectedRevision) };
  if (name === RunOperations.claim || name === RunOperations.renew)
    return { ...base, leaseSeconds: Number(input.leaseSeconds) };
  if (name === RunOperations.finish) return { ...base, success: input.success === RunField.truth };
  if (name === RunOperations.challenge)
    return {
      ...base,
      counterexample: String(input.counterexample ?? TextSymbol.Empty).trim() || null,
    };
  if (name === RunOperations.arbitrate)
    return { ...base, step: String(input.step ?? TextSymbol.Empty).trim() || null };
  if (name === RunOperations.request)
    return {
      ...base,
      responderId: String(input.responderId ?? TextSymbol.Empty).trim() || null,
      deadlineSeconds: Number(input.deadlineSeconds),
    };
  return base;
}
export async function runsSubmit(
  form: FormData,
  name: string,
  registry: readonly OperationDefinition[],
  identity: Identity,
  telemetry: Telemetry,
): Promise<string> {
  if (new Set([...form.keys()]).size !== [...form].length) throw new Error(ErrorCode.invalid);
  const payload = runSubmissionPayload(name, Object.fromEntries(form));
  const response = await invoke(find(registry, name), identity, payload, telemetry);
  if (name === RunOperations.stop) {
    RunStoppedResultSchema.parse(response);
    return RunLimits.href;
  }
  const record = RunResultSchema.parse(response).result;
  return RunLimits.href + RunField.idQuery + record.id;
}
