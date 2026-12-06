import { AccessRole, CatalogKind, ErrorCode } from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import type { CatalogContent, Identity, Transaction } from "@titan/types";
import { currentSelection } from "./project-contexts.ts";
import { requiredProject } from "./projects.ts";
import { CatalogError } from "./validation.ts";

function itemProject(content: CatalogContent): string | null {
  return (
    content.access?.projectId ?? (content.kind === CatalogKind.knowledge ? content.projectId : null)
  );
}

export async function selectedProject(
  transaction: Transaction,
  identity: Identity,
): Promise<string | null> {
  const selection = await currentSelection(transaction, identity);
  return selection.active ? selection.projectId : null;
}

async function writableProject(
  transaction: Transaction,
  identity: Identity,
  projectId: string,
): Promise<void> {
  const project = await requiredProject(transaction, identity, projectId);
  const member = project.members.find((entry) => entry.identityId === identity.identityId);
  if (!project.active || !member || member.role === AccessRole.reader)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

export async function checkNewItemProject(
  transaction: Transaction,
  identity: Identity,
  content: CatalogContent,
): Promise<void> {
  const projectId = await selectedProject(transaction, identity);
  if (itemProject(content) !== projectId)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  if (projectId !== null) await writableProject(transaction, identity, projectId);
  await checkSharedProjects(transaction, identity, content);
}

export async function checkItemProjectWrite(
  transaction: Transaction,
  identity: Identity,
  content: CatalogContent,
): Promise<void> {
  const projectId = await selectedProject(transaction, identity);
  if (
    itemProject(content) !== projectId &&
    (projectId === null || !content.access?.writerProjects?.includes(projectId))
  )
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  if (projectId !== null) await writableProject(transaction, identity, projectId);
}

export async function checkSharedProjects(
  transaction: Transaction,
  identity: Identity,
  content: CatalogContent,
  current?: CatalogContent,
): Promise<void> {
  const projects = new Set([
    ...(content.access?.readerProjects ?? []).filter(
      (id) => !current?.access?.readerProjects?.includes(id),
    ),
    ...(content.access?.writerProjects ?? []).filter(
      (id) => !current?.access?.writerProjects?.includes(id),
    ),
  ]);
  for (const id of projects) {
    const project = await requiredProject(transaction, identity, id);
    if (!project.active) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  }
}
