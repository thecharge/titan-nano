import {
  ErrorCode,
  PeopleSql,
  ProjectOperations,
  ProjectSettings,
  ProjectSql,
} from "@titan/constants";
import { CatalogMessages, ProjectMessages } from "@titan/messages";
import {
  type Database,
  type Identity,
  ProjectContextHistorySchema,
  type ProjectContextRequest,
  ProjectContextRequestSchema,
  ProjectContextsSchema,
  ProjectCountRowsSchema,
  ProjectReleaseSchema,
  type ProjectSelection,
  ProjectSelectionRequestRowsSchema,
  ProjectSelectionRowsSchema,
  ProjectSelectionSchema,
  ProjectSelectSchema,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { queryBeforeDeadline } from "./deadline.ts";
import { saveProjectEvent, saveProjectRequest } from "./project-records.ts";
import { requiredProject } from "./projects.ts";
import { CatalogError, digest } from "./validation.ts";

export class ProjectContexts {
  constructor(private readonly database: Database) {}

  async selection(caller: Identity): Promise<ProjectSelection> {
    const identity = RequestIdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return currentSelection(transaction, identity);
    });
  }

  async list(caller: Identity, input: unknown): Promise<ProjectSelection[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectContextsSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return ProjectSelectionRowsSchema.parse(
        await transaction.unsafe(ProjectSql.contexts, [
          identity.workspaceId,
          identity.identityId,
          request.after,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async select(caller: Identity, input: unknown): Promise<ProjectSelection> {
    return this.write(caller, ProjectSelectSchema.parse(input), true);
  }

  async history(caller: Identity, input: unknown): Promise<ProjectSelection[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectContextHistorySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return ProjectSelectionRowsSchema.parse(
        await transaction.unsafe(ProjectSql.contextRevisions, [
          identity.workspaceId,
          identity.identityId,
          request.contextId,
          request.before,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async release(caller: Identity, input: unknown): Promise<ProjectSelection> {
    return this.write(caller, { ...ProjectReleaseSchema.parse(input), projectId: null }, false);
  }

  private async write(
    caller: Identity,
    input: unknown,
    active: boolean,
  ): Promise<ProjectSelection> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectContextRequestSchema.parse({
      ...ProjectSelectSchema.parse(input),
      contextId: identity.contextId ?? ProjectSettings.defaultContext,
    });
    const operation = active ? ProjectOperations.select : ProjectOperations.release;
    return this.database.begin(async (transaction) => {
      await queryBeforeDeadline(transaction.unsafe(PeopleSql.lock, [identity.workspaceId]));
      await authorize(transaction, identity, false);
      const replay = await previousSelection(transaction, identity, operation, request);
      if (replay) return replay;
      const current = await currentSelection(transaction, identity);
      if (current.revision !== request.expectedRevision)
        throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
      await checkSelectedProject(transaction, identity, request.projectId);
      if (active && !current.active) await checkContextCapacity(transaction, identity);
      const record = ProjectSelectionSchema.parse({
        ...current,
        revision: current.revision + 1,
        projectId: request.projectId,
        active,
      });
      await saveSelection(transaction, record);
      await saveProjectEvent(transaction, identity, operation, record.contextId, record.revision);
      await saveProjectRequest(transaction, identity, operation, request, record);
      return record;
    });
  }
}

export async function currentSelection(
  transaction: Transaction,
  identity: Identity,
): Promise<ProjectSelection> {
  const contextId = identity.contextId ?? ProjectSettings.defaultContext;
  const record = ProjectSelectionRowsSchema.parse(
    await transaction.unsafe(ProjectSql.context, [
      identity.workspaceId,
      identity.identityId,
      contextId,
    ]),
  )[0]?.record;
  return (
    record ?? {
      workspaceId: identity.workspaceId,
      identityId: identity.identityId,
      contextId,
      revision: 0,
      projectId: null,
      active: false,
    }
  );
}

async function checkSelectedProject(
  transaction: Transaction,
  identity: Identity,
  projectId: string | null,
): Promise<void> {
  if (!projectId) return;
  const project = await requiredProject(transaction, identity, projectId);
  if (!project.active) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

async function previousSelection(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  request: ProjectContextRequest,
) {
  const replay = ProjectSelectionRequestRowsSchema.parse(
    await transaction.unsafe(ProjectSql.replay, [
      identity.workspaceId,
      identity.identityId,
      operation,
      request.requestKey,
    ]),
  )[0];
  if (!replay) return null;
  if (replay.digest !== digest(request))
    throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
  await checkSelectedProject(transaction, identity, replay.response.projectId);
  return replay.response;
}

async function checkContextCapacity(transaction: Transaction, identity: Identity): Promise<void> {
  const count = ProjectCountRowsSchema.parse(
    await transaction.unsafe(ProjectSql.contextCount, [identity.workspaceId, identity.identityId]),
  )[0]?.count;
  if (count === undefined || count >= ProjectSettings.contexts)
    throw new CatalogError(ErrorCode.unavailable, ProjectMessages.contextCapacity);
}

async function saveSelection(transaction: Transaction, record: ProjectSelection): Promise<void> {
  await transaction.unsafe(ProjectSql.contextSave, [
    record.workspaceId,
    record.identityId,
    record.contextId,
    record.revision,
    record.projectId,
    record.active,
  ]);
  await transaction.unsafe(ProjectSql.contextHistory, [
    record.workspaceId,
    record.identityId,
    record.contextId,
    record.revision,
    record,
  ]);
}
