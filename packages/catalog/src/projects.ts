import { AccessRole, ErrorCode, PeopleSql, ProjectOperations, ProjectSql } from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import {
  type Database,
  EventRowsSchema,
  type Identity,
  MembershipRowsSchema,
  type Project,
  type ProjectCreate,
  ProjectCreateSchema,
  ProjectEventsSchema,
  ProjectHistorySchema,
  ProjectListSchema,
  ProjectPeopleRowsSchema,
  ProjectPeopleSchema,
  ProjectReadSchema,
  ProjectRequestRowsSchema,
  ProjectRowsSchema,
  ProjectSchema,
  type ProjectUpdate,
  ProjectUpdateSchema,
  RequestIdentitySchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { queryBeforeDeadline } from "./deadline.ts";
import { saveProjectEvent, saveProjectRequest } from "./project-records.ts";
import { CatalogError, digest } from "./validation.ts";

export class ProjectStore {
  constructor(private readonly database: Database) {}

  async create(caller: Identity, input: unknown): Promise<Project> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectCreateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await queryBeforeDeadline(transaction.unsafe(PeopleSql.lock, [identity.workspaceId]));
      await authorize(transaction, identity, true);
      const replay = await previousProjectRequest(
        transaction,
        identity,
        ProjectOperations.create,
        request,
      );
      if (replay) return replay;
      const record = ProjectSchema.parse({
        workspaceId: identity.workspaceId,
        id: crypto.randomUUID(),
        revision: 1,
        createdBy: identity.identityId,
        name: request.name,
        description: request.description,
        active: true,
        members: [{ identityId: identity.identityId, role: AccessRole.owner }],
      });
      await checkProjectMembers(transaction, record);
      await transaction.unsafe(ProjectSql.create, [identity.workspaceId, record.id, record]);
      await saveProject(transaction, identity, record);
      await saveProjectRequest(transaction, identity, ProjectOperations.create, request, record);
      return record;
    });
  }

  async read(caller: Identity, input: unknown): Promise<Project> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return requiredProject(transaction, identity, request.id);
    });
  }

  async people(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectPeopleSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      await requiredProject(transaction, identity, request.id);
      return ProjectPeopleRowsSchema.parse(
        await transaction.unsafe(ProjectSql.people, [
          identity.workspaceId,
          request.id,
          identity.identityId,
          request.after,
          request.search,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async list(caller: Identity, input: unknown): Promise<Project[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return ProjectRowsSchema.parse(
        await transaction.unsafe(ProjectSql.list, [
          identity.workspaceId,
          identity.identityId,
          request.after,
          request.active,
          request.search,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async update(caller: Identity, input: unknown): Promise<Project> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await queryBeforeDeadline(transaction.unsafe(PeopleSql.lock, [identity.workspaceId]));
      await authorize(transaction, identity, true);
      const current = await ownedProject(transaction, identity, request.id);
      const replay = await previousProjectRequest(
        transaction,
        identity,
        ProjectOperations.update,
        request,
      );
      if (replay) return replay;
      if (current.revision !== request.expectedRevision)
        throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
      const record = ProjectSchema.parse({
        ...current,
        name: request.name,
        description: request.description,
        members: request.members,
        active: request.active,
        revision: current.revision + 1,
      });
      await checkProjectMembers(transaction, record);
      await transaction.unsafe(ProjectSql.update, [
        identity.workspaceId,
        record.id,
        record.revision,
        record,
      ]);
      await saveProject(transaction, identity, record);
      await saveProjectRequest(transaction, identity, ProjectOperations.update, request, record);
      return record;
    });
  }

  async history(caller: Identity, input: unknown): Promise<Project[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectHistorySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      await requiredProject(transaction, identity, request.id);
      return ProjectRowsSchema.parse(
        await transaction.unsafe(ProjectSql.history, [
          identity.workspaceId,
          request.id,
          identity.identityId,
          request.before,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async events(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = ProjectEventsSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      const [row] = EventRowsSchema.parse(
        await transaction.unsafe(ProjectSql.events, [
          identity.workspaceId,
          request.after,
          request.limit,
          identity.identityId,
        ]),
      );
      if (!row) throw new RangeError(CatalogMessages.missing);
      return row.page;
    });
  }
}

export async function requiredProject(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<Project> {
  const record = ProjectRowsSchema.parse(
    await transaction.unsafe(ProjectSql.read, [identity.workspaceId, id, identity.identityId]),
  )[0]?.record;
  if (!record) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  return record;
}

async function ownedProject(
  transaction: Transaction,
  identity: Identity,
  id: string,
): Promise<Project> {
  const record = await requiredProject(transaction, identity, id);
  if (
    !record.members.some(
      (member) => member.identityId === identity.identityId && member.role === AccessRole.owner,
    )
  )
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
  return record;
}

async function previousProjectRequest(
  transaction: Transaction,
  identity: Identity,
  operation: string,
  request: ProjectCreate | ProjectUpdate,
) {
  const replay = ProjectRequestRowsSchema.parse(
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
  await ownedProject(transaction, identity, replay.response.id);
  return replay.response;
}

async function checkProjectMembers(transaction: Transaction, record: Project): Promise<void> {
  let owners = 0;
  for (const member of record.members) {
    const current = MembershipRowsSchema.parse(
      await transaction.unsafe(ProjectSql.member, [record.workspaceId, member.identityId]),
    )[0];
    if (!current) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
    if (member.role === AccessRole.owner && current.role !== AccessRole.reader) owners++;
  }
  if (!owners) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

async function saveProject(
  transaction: Transaction,
  identity: Identity,
  record: Project,
): Promise<void> {
  await transaction.unsafe(ProjectSql.save, [
    record.workspaceId,
    record.id,
    record.revision,
    identity.identityId,
    record,
  ]);
  await transaction.unsafe(ProjectSql.membersClear, [record.workspaceId, record.id]);
  for (const member of record.members)
    await transaction.unsafe(ProjectSql.memberSave, [
      record.workspaceId,
      record.id,
      member.identityId,
      member.role,
    ]);
  await saveProjectEvent(
    transaction,
    identity,
    record.revision === 1 ? ProjectOperations.create : ProjectOperations.update,
    record.id,
    record.revision,
  );
}
