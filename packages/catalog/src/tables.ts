import { SettingsTable } from "@titan/constants";
import type { JsonColumn } from "@titan/types";
import { customType, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

const jsonValue = (name: string) =>
  customType<JsonColumn>({ dataType: () => SettingsTable.jsonType })(name);

export const settingsRevision = pgTable(SettingsTable.name, {
  workspaceId: uuid(SettingsTable.workspaceId).notNull(),
  revision: integer(SettingsTable.revision).notNull(),
  authorId: uuid(SettingsTable.authorId).notNull(),
  requestKey: text(SettingsTable.requestKey).notNull(),
  digest: text(SettingsTable.digest).notNull(),
  values: jsonValue(SettingsTable.values).notNull(),
  changed: jsonValue(SettingsTable.changed).notNull(),
  createdAt: timestamp(SettingsTable.createdAt, {
    withTimezone: true,
  })
    .notNull()
    .defaultNow(),
});
