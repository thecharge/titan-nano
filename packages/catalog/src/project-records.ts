import { CatalogSql, EventSettings, ProjectSql } from "@titan/constants";
import type {
  Identity,
  Project,
  ProjectContextRequest,
  ProjectCreate,
  ProjectSelect,
  ProjectSelection,
  ProjectUpdate,
  Transaction,
} from "@titan/types";
import { queryBeforeDeadline } from "./deadline.ts";
import { digest } from "./validation.ts";

export async function saveProjectEvent(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  id: string,
  revision: number,
): Promise<void> {
  await queryBeforeDeadline(
    transaction.unsafe(CatalogSql.requestLock, [EventSettings.lockPrefix + identity.workspaceId]),
  );
  await transaction.unsafe(CatalogSql.event, [
    identity.workspaceId,
    identity.identityId,
    operation,
    id,
    revision,
  ]);
}

export async function saveProjectRequest(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  request: ProjectCreate | ProjectUpdate | ProjectSelect | ProjectContextRequest,
  response: Project | ProjectSelection,
): Promise<void> {
  await transaction.unsafe(ProjectSql.requestSave, [
    identity.workspaceId,
    identity.identityId,
    operation,
    request.requestKey,
    digest(request),
    response,
  ]);
}
