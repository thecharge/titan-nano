import {
  ArbitrationDecision,
  ChallengeableStepStates,
  ChallengeVerdict,
  ErrorCode,
  HelperRequestState,
  PublicationState,
  RevisableStepStates,
  RunLimits,
  RunState,
  StepState,
} from "@titan/constants";
import { CatalogMessages, RunMessages } from "@titan/messages";
import type {
  ArbitrationCheck,
  ChallengerAdmission,
  Identity,
  PinnedReference,
  RunAnswer,
  RunArbitrate,
  RunArbitrationRecord,
  RunChallenge,
  RunRecord,
  RunRequest,
  RunStep,
} from "@titan/types";
import { CatalogError } from "./validation.ts";

function matchesReference(candidate: PinnedReference | null, expected: PinnedReference): boolean {
  return (
    candidate !== null && candidate.id === expected.id && candidate.revision === expected.revision
  );
}

export function admitChallenger(check: ChallengerAdmission): boolean {
  if (check.builderId !== null && check.callerId === check.builderId) return false;
  if (check.builders.includes(check.callerId)) return false;
  if (check.builderPersonaId !== null && check.challengerPersona?.id === check.builderPersonaId)
    return false;
  if (check.requiredChallengers.length === 0) return true;
  return check.requiredChallengers.some((expected) =>
    matchesReference(check.challengerPersona, expected),
  );
}

export function admitStepAcceptance(check: ArbitrationCheck): boolean {
  if (!check.candidateDigest) return false;
  const current = check.challenges.filter(
    (entry) => entry.candidateDigest === check.candidateDigest,
  );
  if (current.some((entry) => entry.verdict === ChallengeVerdict.refuted)) return false;
  const passes = current.filter(
    (entry) =>
      entry.verdict === ChallengeVerdict.passed &&
      entry.actorId !== check.builderId &&
      !check.builders.includes(entry.actorId),
  );
  if (passes.length === 0) return false;
  if (check.requiredChallengers.length === 0) return true;
  return check.requiredChallengers.every((expected) =>
    passes.some((entry) => matchesReference(entry.persona, expected)),
  );
}

function requiredReferences(step: RunStep): PinnedReference[] {
  return (step.challengers ?? []).map((entry) => ({ id: entry.id, revision: entry.revision }));
}

function failConflict(): never {
  throw new CatalogError(ErrorCode.conflict, RunMessages.conflict);
}

function findStep(record: RunRecord, key: string): RunStep {
  const step = record.steps.find((entry) => entry.key === key);
  if (!step) failConflict();
  return step;
}

export function applyChallenge(record: RunRecord, identity: Identity, request: RunChallenge): void {
  const step = findStep(record, request.step);
  if (
    !ChallengeableStepStates.some((state) => state === step.state) ||
    step.candidateDigest !== request.candidateDigest
  )
    failConflict();
  const allowed = admitChallenger({
    callerId: identity.identityId,
    builderId: step.actorId,
    builders: step.builders ?? [],
    builderPersonaId: step.persona?.id ?? null,
    challengerPersona: request.persona,
    requiredChallengers: requiredReferences(step),
  });
  if (!allowed) throw new CatalogError(ErrorCode.denied, RunMessages.selfChallenge);
  if (request.verdict === ChallengeVerdict.refuted && !request.counterexample)
    throw new CatalogError(ErrorCode.invalid, RunMessages.counterexampleRequired);
  const challenges = step.challenges ?? [];
  if (challenges.length >= RunLimits.challenges) failConflict();
  challenges.push({
    id: crypto.randomUUID(),
    candidateDigest: request.candidateDigest,
    verdict: request.verdict,
    actorId: identity.identityId,
    persona: request.persona,
    command: request.command,
    evidence: request.evidence,
    counterexample: request.counterexample,
    time: Date.now(),
    round: challenges.length + 1,
  });
  step.challenges = challenges;
  if (request.verdict === ChallengeVerdict.refuted) {
    const exhausted = step.attempts >= RunLimits.attempts;
    step.state = exhausted ? StepState.blocked : StepState.revising;
    record.state = exhausted ? RunState.blocked : RunState.running;
    return;
  }
  step.state = StepState.challenged;
  record.state = RunState.running;
}

function appendArbitration(record: RunRecord, entry: RunArbitrationRecord): void {
  const list = record.arbitrations ?? [];
  if (list.length >= RunLimits.arbitrations) failConflict();
  list.push(entry);
  record.arbitrations = list;
}

function acceptStep(record: RunRecord, identity: Identity, request: RunArbitrate): void {
  const step = findStep(record, request.step ?? RunLimits.view);
  const accepted = admitStepAcceptance({
    candidateDigest: step.candidateDigest ?? null,
    builderId: step.actorId,
    builders: step.builders ?? [],
    requiredChallengers: requiredReferences(step),
    challenges: step.challenges ?? [],
  });
  if (!accepted) throw new CatalogError(ErrorCode.conflict, RunMessages.arbitrationBlocked);
  step.state = StepState.accepted;
  appendArbitration(record, {
    id: crypto.randomUUID(),
    step: step.key,
    candidateDigest: step.candidateDigest ?? null,
    decision: request.decision,
    actorId: identity.identityId,
    reason: request.reason,
    time: Date.now(),
  });
  record.state = RunState.running;
}

function acceptRun(record: RunRecord, identity: Identity, request: RunArbitrate): void {
  if (!record.steps.every((step) => step.state === StepState.accepted && step.candidateDigest))
    throw new CatalogError(ErrorCode.conflict, RunMessages.arbitrationBlocked);
  const now = Date.now();
  appendArbitration(record, {
    id: crypto.randomUUID(),
    step: null,
    candidateDigest: null,
    decision: request.decision,
    actorId: identity.identityId,
    reason: request.reason,
    time: now,
  });
  const candidateDigests = Object.fromEntries(
    record.steps.map((step) => [step.key, step.candidateDigest ?? RunLimits.view]),
  );
  const challengeCount = record.steps.reduce(
    (total, step) => total + (step.challenges?.length ?? 0),
    0,
  );
  record.state = RunState.accepted;
  record.deliveryPacket = {
    acceptedAt: now,
    acceptedBy: identity.identityId,
    workflowId: record.workflow.id,
    workflowRevision: record.workflow.revision,
    candidateDigests,
    challengeCount,
    arbitrationCount: record.arbitrations?.length ?? 1,
    publicationState: PublicationState.pendingAuthority,
  };
}

function reviseStep(record: RunRecord, identity: Identity, request: RunArbitrate): void {
  if (!request.step) failConflict();
  const step = findStep(record, request.step);
  if (!RevisableStepStates.some((state) => state === step.state)) failConflict();
  step.state = StepState.revising;
  record.deliveryPacket = null;
  record.state = RunState.running;
  appendArbitration(record, {
    id: crypto.randomUUID(),
    step: step.key,
    candidateDigest: step.candidateDigest ?? null,
    decision: request.decision,
    actorId: identity.identityId,
    reason: request.reason,
    time: Date.now(),
  });
}

function blockTarget(record: RunRecord, identity: Identity, request: RunArbitrate): void {
  const step = request.step ? findStep(record, request.step) : null;
  if (step) step.state = StepState.blocked;
  record.state = RunState.blocked;
  appendArbitration(record, {
    id: crypto.randomUUID(),
    step: step?.key ?? null,
    candidateDigest: step?.candidateDigest ?? null,
    decision: request.decision,
    actorId: identity.identityId,
    reason: request.reason,
    time: Date.now(),
  });
}

export function applyArbitration(
  record: RunRecord,
  identity: Identity,
  request: RunArbitrate,
): void {
  if (record.ownerId !== identity.identityId)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  if (request.decision === ArbitrationDecision.accept) {
    if (request.step) acceptStep(record, identity, request);
    else acceptRun(record, identity, request);
    return;
  }
  if (request.decision === ArbitrationDecision.revise) {
    reviseStep(record, identity, request);
    return;
  }
  blockTarget(record, identity, request);
}

export function applyHelperRequest(
  record: RunRecord,
  step: RunStep,
  identity: Identity,
  request: RunRequest,
): void {
  const requests = step.requests ?? [];
  if (requests.length >= RunLimits.requests) failConflict();
  requests.push({
    id: crypto.randomUUID(),
    originActorId: identity.identityId,
    responderId: request.responderId ?? record.ownerId,
    question: request.question,
    deadline: Date.now() + request.deadlineSeconds * RunLimits.milliseconds,
    status: HelperRequestState.open,
    answer: null,
    answeredBy: null,
    answeredAt: null,
  });
  step.requests = requests;
  step.state = StepState.waiting;
  step.token = null;
  step.expiresAt = null;
  record.state = RunState.running;
}

export function applyHelperAnswer(record: RunRecord, identity: Identity, request: RunAnswer): void {
  const step = findStep(record, request.step);
  if (step.state !== StepState.waiting) failConflict();
  const open = (step.requests ?? []).find(
    (entry) => entry.id === request.requestId && entry.status === HelperRequestState.open,
  );
  if (!open) throw new CatalogError(ErrorCode.conflict, RunMessages.requestExpired);
  if (open.responderId !== identity.identityId)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  if (Date.now() >= open.deadline)
    throw new CatalogError(ErrorCode.conflict, RunMessages.requestExpired);
  open.status = HelperRequestState.answered;
  open.answer = request.answer;
  open.answeredBy = identity.identityId;
  open.answeredAt = Date.now();
  step.state = StepState.revising;
  record.state = RunState.running;
}
