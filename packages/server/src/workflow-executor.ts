import type { Catalog } from "@titan/catalog";
import {
  CatalogKind,
  ComponentJobState,
  RunChainSettings,
  RunLimits,
  ScriptExecutionStatus,
  StepState,
  TextSymbol,
  WorkflowStepKind,
} from "@titan/constants";
import { RunMessages } from "@titan/messages";
import {
  type CatalogRecord,
  type ComponentDispatchOutcome,
  type Identity,
  RunExecuteChainSchema,
  type RunRecord,
  type Workflow,
  type WorkflowStep,
} from "@titan/types";
import { dispatchComponent } from "./component-runner.ts";
import { runBoundScript } from "./script-runner.ts";

function isAutomatedStep(step: WorkflowStep): boolean {
  return (
    step.stepKind === WorkflowStepKind.component ||
    step.stepKind === WorkflowStepKind.script ||
    step.stepKind === WorkflowStepKind.template
  );
}

function findPinned(
  inputs: readonly CatalogRecord[],
  id: string,
  revision: number,
): CatalogRecord | undefined {
  return inputs.find((entry) => entry.id === id && entry.revision === revision);
}

function resolveMapping(
  mapping: Readonly<Record<string, string>> | undefined,
  outputs: ReadonlyMap<string, string>,
  brief: string,
): Record<string, string> {
  if (!mapping) return { brief };
  const resolved: Record<string, string> = {};
  for (const [key, raw] of Object.entries(mapping)) {
    resolved[key] = raw.replace(
      RunChainSettings.stepPattern,
      (_full, upstream: string) => outputs.get(upstream) ?? TextSymbol.Empty,
    );
  }
  return resolved;
}

function renderBoundTemplate(body: string, fields: Readonly<Record<string, string>>): string {
  return body.replace(
    RunChainSettings.fieldPattern,
    (_full, name: string) => fields[name] ?? TextSymbol.Empty,
  );
}

async function runSingleStep(
  step: WorkflowStep,
  inputs: readonly CatalogRecord[],
  mapped: Readonly<Record<string, string>>,
): Promise<ComponentDispatchOutcome> {
  const payload = JSON.stringify(mapped);
  if (step.stepKind === WorkflowStepKind.component && step.component) {
    const pinned = findPinned(inputs, step.component.id, step.component.revision);
    if (pinned?.content.kind === CatalogKind.component) {
      const connection = pinned.content.connection;
      const routeKey = step.route ?? pinned.content.routes[0]?.key ?? step.key;
      return dispatchComponent(
        connection.type,
        connection.endpoint,
        connection.language,
        connection.code,
        routeKey,
        payload,
        connection.timeoutMs,
      );
    }
  }
  if (step.stepKind === WorkflowStepKind.script && step.script) {
    const pinned = findPinned(inputs, step.script.id, step.script.revision);
    if (pinned?.content.kind === CatalogKind.script) {
      const outcome = await runBoundScript(
        pinned.content.language.trim().toLowerCase(),
        pinned.content.code,
        payload,
        RunChainSettings.defaultTimeoutMs,
      );
      const ok = outcome.status === ScriptExecutionStatus.completed;
      return {
        state: ok ? ComponentJobState.completed : ComponentJobState.failed,
        output: ok ? outcome.stdout : null,
        error: ok ? null : outcome.stderr,
      };
    }
  }
  if (step.stepKind === WorkflowStepKind.template && step.template) {
    const pinned = findPinned(inputs, step.template.id, step.template.revision);
    if (pinned?.content.kind === CatalogKind.template) {
      return {
        state: ComponentJobState.completed,
        output: renderBoundTemplate(pinned.content.body, mapped),
        error: null,
      };
    }
  }
  return { state: ComponentJobState.failed, output: null, error: RunMessages.missingBinding };
}

function collectOutputs(record: RunRecord): Map<string, string> {
  const outputs = new Map<string, string>();
  for (const step of record.steps) {
    if (step.output !== null) outputs.set(step.key, step.output);
  }
  return outputs;
}

function nextRunnableStep(record: RunRecord, workflow: Workflow): WorkflowStep | null {
  for (const spec of workflow.steps) {
    if (!isAutomatedStep(spec)) continue;
    const live = record.steps.find((entry) => entry.key === spec.key);
    if (!live || live.state !== StepState.queued) continue;
    const ready = spec.after.every((dep) => {
      const upstream = record.steps.find((entry) => entry.key === dep);
      return (
        upstream !== undefined &&
        (upstream.state === StepState.accepted || upstream.state === StepState.reported)
      );
    });
    if (ready) return spec;
  }
  return null;
}

export async function executeWorkflowChain(
  catalog: Catalog,
  identity: Identity,
  input: unknown,
): Promise<RunRecord> {
  const request = RunExecuteChainSchema.parse(input);
  let record = await catalog.runs.read(identity, { id: request.id });
  if (record.workflow.content.kind !== CatalogKind.workflow) return record;
  const workflow = record.workflow.content;
  const sessionId = crypto.randomUUID();
  for (let count = 0; count < RunLimits.steps; count += 1) {
    const next = nextRunnableStep(record, workflow);
    if (!next) break;
    const outputs = collectOutputs(record);
    const mapped = resolveMapping(next.inputMapping, outputs, record.brief);
    record = await catalog.runs.claim(identity, {
      id: record.id,
      expectedRevision: record.revision,
      requestKey: request.requestKey + TextSymbol.Colon + next.key + RunChainSettings.claimSuffix,
      step: next.key,
      sessionId,
      harness: RunChainSettings.harnessName,
      leaseSeconds: RunLimits.leaseSeconds,
    });
    const claimed = record.steps.find((entry) => entry.key === next.key);
    if (!claimed?.token) break;
    const outcome = await runSingleStep(next, record.inputs, mapped);
    const ok = outcome.state === ComponentJobState.completed;
    const text = (ok ? outcome.output : outcome.error) || RunChainSettings.emptyJson;
    record = await catalog.runs.finish(identity, {
      id: record.id,
      expectedRevision: record.revision,
      requestKey: request.requestKey + TextSymbol.Colon + next.key + RunChainSettings.finishSuffix,
      step: next.key,
      sessionId,
      token: claimed.token,
      success: ok,
      output: text.slice(0, RunLimits.output),
    });
    if (!ok) break;
  }
  return record;
}
