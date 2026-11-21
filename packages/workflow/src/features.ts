import {
  AgentTool,
  ErrorCode,
  PendingFeature,
  RuntimeLimit,
  VerifyKind,
  WorkflowField,
} from "@titan/constants";
import { TitanError } from "@titan/errors";
import { featurePending } from "@titan/messages";
import type { Plan, Step, VerifyEntry } from "@titan/types";
import { personaAction, resolvedPersona } from "./personas.ts";

function otherKind(checks: readonly VerifyEntry[]): boolean {
  return checks.some((check) => check.kind === VerifyKind.Smt);
}

function pendingFeature(plan: Plan, step: Step): PendingFeature | undefined {
  if ((step.candidates ?? 1) > 1 && !supportsCandidates(plan, step))
    return PendingFeature.Candidates;
  if (step.candidate_backends) return PendingFeature.CandidateBackends;
  if (step.verify.some((check) => check.kind === VerifyKind.Smt)) return PendingFeature.Verify;
  return undefined;
}

function supportsCandidates(plan: Plan, step: Step): boolean {
  if ((step.candidates ?? 1) > RuntimeLimit.PendingOperations) return false;
  if (step.split || step.reconcile || step.checks.length || step.verify.length || !step.judge)
    return false;
  const worker = personaAction(step.do)?.persona;
  if (!worker) return false;
  const workerPersona = resolvedPersona(plan.workflow, worker);
  if (
    workerPersona.request_turns ||
    workerPersona.tools.includes(AgentTool.Bash) ||
    (!step.files &&
      workerPersona.tools.some((tool) => tool === AgentTool.Write || tool === AgentTool.Edit))
  )
    return false;
  const personas: (string | undefined)[] = [step.judge];
  for (const review of step.falsify) {
    if (WorkflowField.Script in review && step.files?.length) continue;
    personas.push(personaAction(review)?.persona);
  }
  return personas.every((id) => {
    if (!id) return false;
    const persona = resolvedPersona(plan.workflow, id);
    return (
      !persona.request_turns &&
      persona.tools.every((tool) =>
        [AgentTool.Read, AgentTool.Glob, AgentTool.Grep].some((allowed) => allowed === tool),
      )
    );
  });
}

export function assertBuiltFeatures(plan: Plan): void {
  for (const step of plan.nodes) {
    const feature = pendingFeature(plan, step);
    if (feature) throw new TitanError(ErrorCode.NotBuilt, featurePending(step.id, feature));
  }
  if (otherKind(plan.workflow.verify ?? []))
    throw new TitanError(
      ErrorCode.NotBuilt,
      featurePending(plan.workflow.name, PendingFeature.Verify),
    );
}
