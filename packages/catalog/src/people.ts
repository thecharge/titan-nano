import {
  AccessRole,
  CatalogSql,
  ErrorCode,
  EventSettings,
  PeopleOperations,
  PeopleSql,
  ProjectSql,
} from "@titan/constants";
import { CatalogMessages, PeopleMessages, ProjectMessages } from "@titan/messages";
import {
  type Database,
  EventRowsSchema,
  type Identity,
  IdentitySchema,
  PeopleEventsSchema,
  PeopleListSchema,
  type Person,
  PersonHistorySchema,
  PersonIdsSchema,
  PersonReadSchema,
  PersonReplayRowsSchema,
  PersonRowsSchema,
  type PersonUpdate,
  PersonUpdateSchema,
  ProjectCountRowsSchema,
  RequestIdentitySchema,
  type SubjectBinding,
  SubjectBindingSchema,
  type Transaction,
} from "@titan/types";
import { authorize } from "./access.ts";
import { keepReachableOwner } from "./auth.ts";
import { queryBeforeDeadline } from "./deadline.ts";
import { CatalogError, digest } from "./validation.ts";

export class PeopleStore {
  constructor(private readonly database: Database) {}

  async me(caller: Identity): Promise<Person> {
    const identity = RequestIdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return requiredPerson(transaction, identity.workspaceId, identity.identityId);
    });
  }

  async read(caller: Identity, input: unknown): Promise<Person> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = PersonReadSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      return requiredPerson(transaction, identity.workspaceId, request.identityId);
    });
  }

  async list(caller: Identity, input: unknown): Promise<Person[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = PeopleListSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      const ids = PersonIdsSchema.parse(
        await transaction.unsafe(PeopleSql.list, [
          identity.workspaceId,
          request.after,
          request.limit,
        ]),
      );
      const result: Person[] = [];
      for (const id of ids)
        result.push(await requiredPerson(transaction, identity.workspaceId, id.identityId));
      return result;
    });
  }

  async update(caller: Identity, input: unknown): Promise<Person> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = PersonUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await queryBeforeDeadline(transaction.unsafe(PeopleSql.lock, [identity.workspaceId]));
      await owner(transaction, identity);
      const replay = await previousRequest(transaction, identity, request);
      if (replay) return replay;
      const current = await person(transaction, identity.workspaceId, request.identityId);
      if ((current?.revision ?? 0) !== request.expectedRevision)
        throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
      const record: Person = {
        workspaceId: identity.workspaceId,
        identityId: request.identityId,
        revision: (current?.revision ?? 0) + 1,
        name: request.name,
        role: request.role,
        active: request.active,
        bindings: request.bindings,
      };
      await savePerson(transaction, identity, request, record);
      await keepProjectOwners(transaction, identity.workspaceId, request.identityId);
      await keepReachableOwner(transaction, identity.workspaceId);
      return record;
    });
  }

  async history(caller: Identity, input: unknown): Promise<Person[]> {
    const identity = RequestIdentitySchema.parse(caller);
    const request = PersonHistorySchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      await requiredPerson(transaction, identity.workspaceId, request.identityId);
      return PersonRowsSchema.parse(
        await transaction.unsafe(PeopleSql.history, [
          identity.workspaceId,
          request.identityId,
          request.before,
          request.limit,
        ]),
      ).map((row) => row.record);
    });
  }

  async events(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = PeopleEventsSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      const [row] = EventRowsSchema.parse(
        await transaction.unsafe(PeopleSql.events, [
          identity.workspaceId,
          request.after,
          request.limit,
        ]),
      );
      if (!row) throw new RangeError(CatalogMessages.missing);
      return row.page;
    });
  }

  async resolve(workspaceId: string, input: SubjectBinding): Promise<Identity> {
    const workspace = IdentitySchema.shape.workspaceId.parse(workspaceId);
    const binding = SubjectBindingSchema.parse(input);
    const rows = PersonIdsSchema.parse(
      await queryBeforeDeadline(
        this.database.unsafe(PeopleSql.resolve, [workspace, binding.issuer, binding.subject]),
      ),
    );
    const found = rows[0];
    if (!found) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
    return { workspaceId: workspace, identityId: found.identityId };
  }
}

async function keepProjectOwners(
  transaction: Transaction,
  workspaceId: string,
  identityId: string,
): Promise<void> {
  const rows = ProjectCountRowsSchema.parse(
    await transaction.unsafe(ProjectSql.strandedOwners, [workspaceId, identityId]),
  );
  if (rows[0]?.count !== 0)
    throw new CatalogError(ErrorCode.conflict, ProjectMessages.ownerRequired);
}

async function owner(transaction: Transaction, identity: Identity): Promise<void> {
  if ((await authorize(transaction, identity, false)) !== AccessRole.owner)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

async function person(transaction: Transaction, workspaceId: string, identityId: string) {
  return PersonRowsSchema.parse(
    await transaction.unsafe(PeopleSql.read, [workspaceId, identityId]),
  )[0]?.record;
}

async function requiredPerson(
  transaction: Transaction,
  workspaceId: string,
  identityId: string,
): Promise<Person> {
  const result = await person(transaction, workspaceId, identityId);
  if (!result) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  return result;
}

async function previousRequest(
  transaction: Transaction,
  identity: Identity,
  request: PersonUpdate,
) {
  const replay = PersonReplayRowsSchema.parse(
    await transaction.unsafe(PeopleSql.replay, [
      identity.workspaceId,
      identity.identityId,
      request.requestKey,
    ]),
  )[0];
  if (!replay) return null;
  if (replay.digest !== digest(request))
    throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
  return replay.response;
}

async function saveBindings(transaction: Transaction, record: Person): Promise<void> {
  await transaction.unsafe(PeopleSql.deactivateBindings, [record.workspaceId, record.identityId]);
  for (const binding of record.bindings) {
    const saved = await transaction.unsafe(PeopleSql.bind, [
      record.workspaceId,
      binding.issuer,
      binding.subject,
      record.identityId,
    ]);
    if (saved.length !== 1)
      throw new CatalogError(ErrorCode.conflict, PeopleMessages.bindingConflict);
  }
}

async function savePerson(
  transaction: Transaction,
  identity: Identity,
  request: PersonUpdate,
  record: Person,
): Promise<void> {
  await transaction.unsafe(PeopleSql.membership, [
    record.workspaceId,
    record.identityId,
    record.role,
    record.active,
  ]);
  await saveBindings(transaction, record);
  await transaction.unsafe(PeopleSql.save, [
    record.workspaceId,
    record.identityId,
    record.revision,
    identity.identityId,
    record,
  ]);
  await transaction.unsafe(CatalogSql.requestLock, [EventSettings.lockPrefix + record.workspaceId]);
  await transaction.unsafe(CatalogSql.event, [
    record.workspaceId,
    identity.identityId,
    PeopleOperations.update,
    record.identityId,
    record.revision,
  ]);
  await transaction.unsafe(PeopleSql.requestSave, [
    record.workspaceId,
    identity.identityId,
    request.requestKey,
    digest(request),
    record,
  ]);
}
