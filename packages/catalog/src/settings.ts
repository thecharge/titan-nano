import {
  AccessRole,
  ErrorCode,
  FeatureFields,
  IntegrationProfiles,
  SettingsControl,
  SettingsDefaults,
  SettingsFields,
  SettingsSql,
  SettingsTable,
} from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import {
  type Database,
  type Identity,
  RequestIdentitySchema,
  SettingsChangeSchema,
  SettingsControlSchema,
  SettingsHistoryInputSchema,
  SettingsHistoryRowsSchema,
  type SettingsInputValues,
  SettingsReplayRowsSchema,
  type SettingsState,
  SettingsStateRowsSchema,
  SettingsUpdateSchema,
  type SettingsValues,
  SettingsValuesSchema,
  type Transaction,
} from "@titan/types";
import { and, desc, eq, lt, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sql";
import { authorize } from "./access.ts";
import { settingsRevision } from "./tables.ts";
import { CatalogError, digest } from "./validation.ts";

export class SettingsStore {
  constructor(private readonly database: Database) {}

  async read(caller: Identity) {
    const identity = RequestIdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      return {
        ...(await current(transaction, identity)),
        scope: SettingsControl.workspace,
        controls: controls(),
        integrations: IntegrationProfiles.map((id) => ({ id, status: SettingsControl.pending })),
      };
    });
  }

  async preview(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SettingsChangeSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      const state = await current(transaction, identity);
      checkRevision(state, request.expectedRevision);
      return {
        revision: state.revision,
        values: merged(state, request.values),
        changed: changed(state, merged(state, request.values)),
      };
    });
  }

  async update(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SettingsUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      const db = orm(transaction);
      await transaction.unsafe(SettingsSql.lock, [identity.workspaceId]);
      const replay = SettingsReplayRowsSchema.parse(
        await db
          .select({
            revision: settingsRevision.revision,
            values: settingsRevision.values,
            digest: settingsRevision.digest,
            changed: settingsRevision.changed,
          })
          .from(settingsRevision)
          .where(
            and(
              eq(settingsRevision.workspaceId, identity.workspaceId),
              eq(settingsRevision.authorId, identity.identityId),
              eq(settingsRevision.requestKey, request.requestKey),
            ),
          ),
      )[0];
      if (replay) {
        if (replay.digest !== digest(request))
          throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
        return { revision: replay.revision, values: replay.values, changed: replay.changed };
      }
      const state = await current(transaction, identity);
      checkRevision(state, request.expectedRevision);
      const revision = state.revision + 1;
      const values = merged(state, request.values);
      const differences = changed(state, values);
      await db.insert(settingsRevision).values({
        workspaceId: identity.workspaceId,
        revision,
        authorId: identity.identityId,
        requestKey: request.requestKey,
        digest: digest(request),
        values,
        changed: differences,
      });
      return { revision, values, changed: differences };
    });
  }

  async history(caller: Identity, input: unknown) {
    const identity = RequestIdentitySchema.parse(caller);
    const request = SettingsHistoryInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      return SettingsHistoryRowsSchema.parse(
        await orm(transaction)
          .select({
            revision: settingsRevision.revision,
            authorId: settingsRevision.authorId,
            time: sql.raw(SettingsTable.timeText).mapWith(String),
            values: settingsRevision.values,
          })
          .from(settingsRevision)
          .where(
            and(
              eq(settingsRevision.workspaceId, identity.workspaceId),
              request.before === null ? undefined : lt(settingsRevision.revision, request.before),
            ),
          )
          .orderBy(desc(settingsRevision.revision))
          .limit(request.limit),
      );
    });
  }

  async effective(caller: Identity) {
    const identity = RequestIdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      await authorize(transaction, identity, false);
      return (await current(transaction, identity)).values;
    });
  }
}

async function owner(transaction: Transaction, identity: Identity): Promise<void> {
  if ((await authorize(transaction, identity, false)) !== AccessRole.owner)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

async function current(transaction: Transaction, identity: Identity): Promise<SettingsState> {
  return (
    SettingsStateRowsSchema.parse(
      await orm(transaction)
        .select({ revision: settingsRevision.revision, values: settingsRevision.values })
        .from(settingsRevision)
        .where(eq(settingsRevision.workspaceId, identity.workspaceId))
        .orderBy(desc(settingsRevision.revision))
        .limit(1),
    )[0] ?? { revision: 0, values: SettingsValuesSchema.parse(SettingsDefaults) }
  );
}

function orm(transaction: Transaction) {
  return drizzle({ client: transaction as never });
}

function checkRevision(state: SettingsState, expected: number): void {
  if (state.revision !== expected)
    throw new CatalogError(ErrorCode.conflict, CatalogMessages.conflict);
}

function changed(state: SettingsState, values: SettingsValues): string[] {
  return [...Object.values(SettingsFields), ...Object.values(FeatureFields)].filter(
    (key) => state.values[key] !== values[key],
  );
}

function controls() {
  return Object.values(SettingsFields).map((key) => {
    const schema = SettingsValuesSchema.shape[key].toJSONSchema();
    return SettingsControlSchema.parse({
      key,
      minimum: schema.minimum,
      maximum: schema.maximum,
      default: schema.default,
    });
  });
}

function merged(state: SettingsState, values: SettingsInputValues): SettingsValues {
  return SettingsValuesSchema.parse({
    ...state.values,
    ...Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined)),
  });
}
