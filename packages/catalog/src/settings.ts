import {
  AccessRole,
  CatalogSql,
  ErrorCode,
  FeatureFields,
  IntegrationProfiles,
  SettingsControl,
  SettingsDefaults,
  SettingsFields,
  SettingsSql,
} from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import {
  type Database,
  type Identity,
  IdentitySchema,
  MembershipRowsSchema,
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
import { CatalogError, digest } from "./validation.ts";

export class SettingsStore {
  constructor(private readonly database: Database) {}

  async read(caller: Identity) {
    const identity = IdentitySchema.parse(caller);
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
    const identity = IdentitySchema.parse(caller);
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
    const identity = IdentitySchema.parse(caller);
    const request = SettingsUpdateSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      await transaction.unsafe(SettingsSql.lock, [identity.workspaceId]);
      const replay = SettingsReplayRowsSchema.parse(
        await transaction.unsafe(SettingsSql.previous, [
          identity.workspaceId,
          identity.identityId,
          request.requestKey,
        ]),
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
      await transaction.unsafe(SettingsSql.save, [
        identity.workspaceId,
        revision,
        identity.identityId,
        request.requestKey,
        digest(request),
        values,
        differences,
      ]);
      return { revision, values, changed: differences };
    });
  }

  async history(caller: Identity, input: unknown) {
    const identity = IdentitySchema.parse(caller);
    const request = SettingsHistoryInputSchema.parse(input);
    return this.database.begin(async (transaction) => {
      await owner(transaction, identity);
      return SettingsHistoryRowsSchema.parse(
        await transaction.unsafe(SettingsSql.history, [
          identity.workspaceId,
          request.before,
          request.limit,
        ]),
      );
    });
  }

  async effective(caller: Identity) {
    const identity = IdentitySchema.parse(caller);
    return this.database.begin(async (transaction) => {
      const rows = MembershipRowsSchema.parse(
        await transaction.unsafe(CatalogSql.membership, [
          identity.workspaceId,
          identity.identityId,
        ]),
      );
      if (!rows[0]) throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
      return (await current(transaction, identity)).values;
    });
  }
}

async function owner(transaction: Transaction, identity: Identity): Promise<void> {
  const rows = MembershipRowsSchema.parse(
    await transaction.unsafe(CatalogSql.membership, [identity.workspaceId, identity.identityId]),
  );
  if (rows[0]?.role !== AccessRole.owner)
    throw new CatalogError(ErrorCode.denied, CatalogMessages.denied);
}

async function current(transaction: Transaction, identity: Identity): Promise<SettingsState> {
  return (
    SettingsStateRowsSchema.parse(
      await transaction.unsafe(SettingsSql.latest, [identity.workspaceId]),
    )[0] ?? { revision: 0, values: SettingsValuesSchema.parse(SettingsDefaults) }
  );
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
