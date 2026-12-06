import { createHash } from "node:crypto";
import { CatalogKind, ErrorCode, Text } from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import type {
  CatalogContent,
  CatalogDependency,
  CatalogErrorCode,
  Identity,
  PinnedReference,
  Workflow,
  WorkflowStep,
} from "@titan/types";

export class CatalogError extends Error {
  constructor(
    readonly code: CatalogErrorCode,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
  }
}

export function digest(value: unknown): string {
  return createHash(Text.sha256).update(JSON.stringify(value)).digest(Text.hex);
}

export function checkWorkflow(workflow: Workflow): void {
  const keys = new Set(workflow.steps.map((step) => step.key));
  if (keys.size !== workflow.steps.length) failDependencies();
  for (const step of workflow.steps) checkStepChallengers(step.persona, step.challengers);
  let pending = workflow.steps;
  const completed = new Set<string>();
  while (pending.length > 0) {
    const ready = pending.filter((step) => step.after.every((key) => completed.has(key)));
    if (ready.length === 0) failDependencies();
    for (const step of ready) completed.add(step.key);
    pending = pending.filter((step) => !completed.has(step.key));
  }
}

function checkStepChallengers(
  persona: PinnedReference | null,
  challengers?: readonly PinnedReference[],
): void {
  if (!challengers || challengers.length === 0) return;
  const ids = new Set(challengers.map((entry) => entry.id));
  if (ids.size !== challengers.length || (persona !== null && ids.has(persona.id)))
    throw new CatalogError(ErrorCode.dependencies, CatalogMessages.selfChallenge);
}

export function dependencies(content: CatalogContent): CatalogDependency[] {
  if (
    content.kind === CatalogKind.knowledge ||
    content.kind === CatalogKind.component ||
    content.kind === CatalogKind.script ||
    content.kind === CatalogKind.template
  )
    return [];
  if (content.kind === CatalogKind.skill) {
    return content.dependencies.map((ref) => ({ ...ref, kind: CatalogKind.skill }));
  }
  if (content.kind === CatalogKind.persona) {
    return content.skills.map((ref) => ({ ...ref, kind: CatalogKind.skill }));
  }
  checkWorkflow(content);
  return content.steps.flatMap((step) => workflowReferences(step));
}

function workflowReferences(step: WorkflowStep): CatalogDependency[] {
  const refs: CatalogDependency[] = [{ ...step.skill, kind: CatalogKind.skill }];
  if (step.persona !== null) refs.push({ ...step.persona, kind: CatalogKind.persona });
  if (step.component) refs.push({ ...step.component, kind: CatalogKind.component });
  if (step.script) refs.push({ ...step.script, kind: CatalogKind.script });
  if (step.template) refs.push({ ...step.template, kind: CatalogKind.template });
  for (const challenger of step.challengers ?? [])
    refs.push({ ...challenger, kind: CatalogKind.persona });
  return refs;
}

export function checkKnowledgeOwner(
  content: CatalogContent,
  identity: Identity,
  ownerId = identity.identityId,
): void {
  if (content.kind !== CatalogKind.knowledge) return;
  if (content.ownerId !== ownerId) {
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  }
  if (content.access && content.access.projectId !== content.projectId)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

function sharing(content: CatalogContent): string {
  return digest({
    projectId: content.access?.projectId ?? null,
    readers: (content.access?.readers ?? []).toSorted(),
    writers: (content.access?.writers ?? []).toSorted(),
    readerProjects: (content.access?.readerProjects ?? []).toSorted(),
    writerProjects: (content.access?.writerProjects ?? []).toSorted(),
    knowledgeProject: content.kind === CatalogKind.knowledge ? content.projectId : null,
    knowledgeScope: content.kind === CatalogKind.knowledge ? content.scope : null,
  });
}

export function checkItemSharing(
  content: CatalogContent,
  current: CatalogContent,
  identity: Identity,
  ownerId: string,
): void {
  if (identity.identityId === ownerId || sharing(content) === sharing(current)) return;
  throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

export function failDependencies(): never {
  throw new CatalogError(ErrorCode.dependencies, CatalogMessages.dependencies);
}
