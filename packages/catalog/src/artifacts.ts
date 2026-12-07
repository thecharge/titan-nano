import { ArtifactIndexSql, ErrorCode, ProjectSettings } from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import {
  ArtifactListSchema,
  ArtifactReadSchema,
  type ArtifactRecord,
  type ArtifactRevision,
  ArtifactRevisionReadSchema,
  ArtifactRevisionRowsSchema,
  type ArtifactRoot,
  ArtifactRootRowsSchema,
  ArtifactRootsSchema,
  type ArtifactRootVerifier,
  ArtifactRowsSchema,
  type Database,
  type Identity,
  RequestIdentitySchema,
} from "@titan/types";
import { authorize } from "./access.ts";
import { registerArtifactRoot } from "./artifact-roots.ts";
import { CatalogError } from "./validation.ts";

export class ArtifactIndex {
  constructor(private readonly database: Database) {}

  async registerRoot(
    caller: Identity,
    input: unknown,
    verify: ArtifactRootVerifier,
  ): Promise<ArtifactRoot> {
    return registerArtifactRoot(this.database, caller, input, verify);
  }

  async root(caller: Identity, input: unknown): Promise<ArtifactRoot> {
    const request = ArtifactReadSchema.parse(input);
    return this.inspect(caller, ArtifactIndexSql.root, [request.id], (rows) =>
      requiredRecord(ArtifactRootRowsSchema.parse(rows).map((row) => row.record)),
    );
  }

  async roots(caller: Identity, input: unknown): Promise<ArtifactRoot[]> {
    const request = ArtifactRootsSchema.parse(input);
    return this.inspect(
      caller,
      ArtifactIndexSql.roots,
      [request.after, request.active, request.limit],
      (rows) => ArtifactRootRowsSchema.parse(rows).map((row) => row.record),
    );
  }

  async read(caller: Identity, input: unknown): Promise<ArtifactRecord> {
    const request = ArtifactReadSchema.parse(input);
    return this.inspect(caller, ArtifactIndexSql.read, [request.id], (rows) =>
      requiredRecord(ArtifactRowsSchema.parse(rows).map((row) => row.record)),
    );
  }

  async list(caller: Identity, input: unknown): Promise<ArtifactRecord[]> {
    const request = ArtifactListSchema.parse(input);
    return this.inspect(
      caller,
      ArtifactIndexSql.list,
      [request.after, request.state, request.search, request.mediaType, request.limit],
      (rows) => ArtifactRowsSchema.parse(rows).map((row) => row.record),
    );
  }

  async revision(caller: Identity, input: unknown): Promise<ArtifactRevision> {
    const request = ArtifactRevisionReadSchema.parse(input);
    return this.inspect(caller, ArtifactIndexSql.revision, [request.id, request.revision], (rows) =>
      requiredRecord(ArtifactRevisionRowsSchema.parse(rows).map((row) => row.record)),
    );
  }

  private async inspect<T>(
    caller: Identity,
    query: (typeof ArtifactIndexSql)[keyof typeof ArtifactIndexSql],
    values: readonly unknown[],
    parse: (rows: unknown) => T,
  ): Promise<T> {
    const identity = RequestIdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return parse(
        await transaction.unsafe(query, [
          identity.workspaceId,
          identity.identityId,
          identity.contextId ?? ProjectSettings.defaultContext,
          ...values,
        ]),
      );
    });
  }
}

function requiredRecord<T>(records: readonly T[]): T {
  const record = records[0];
  if (!record) throw new CatalogError(ErrorCode.missing, CatalogMessages.missing);
  return record;
}
