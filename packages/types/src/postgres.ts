import { PostgresConnection, PostgresLimit } from "@titan/constants";
import { z } from "zod";
import { Sha256Schema } from "./hash.ts";

export const PostgresOptionsSchema = z.strictObject({
  url: z.url().max(PostgresLimit.UrlCharacters).regex(PostgresConnection.Protocol),
});
export type PostgresOptions = z.infer<typeof PostgresOptionsSchema>;

export const PostgresMigrationSchema = z.strictObject({
  version: z.number().int().positive().max(PostgresLimit.Migrations),
  digest: Sha256Schema,
  sql: z
    .string()
    .min(1)
    .max(PostgresLimit.MigrationBytes)
    .refine((sql) => Buffer.byteLength(sql) <= PostgresLimit.MigrationBytes),
});
export type PostgresMigration = z.infer<typeof PostgresMigrationSchema>;
export const PostgresMigrationPlanSchema = z
  .array(PostgresMigrationSchema)
  .max(PostgresLimit.Migrations)
  .refine((plan) => plan.every((migration, index) => migration.version === index + 1))
  .refine(
    (plan) =>
      plan.reduce((bytes, migration) => bytes + Buffer.byteLength(migration.sql), 0) <=
      PostgresLimit.PlanBytes,
  );
export type PostgresMigrationPlan = z.infer<typeof PostgresMigrationPlanSchema>;
export const PostgresMigrationLedgerSchema = z
  .array(PostgresMigrationSchema.omit({ sql: true }))
  .max(PostgresLimit.Migrations);
export type PostgresMigrationLedger = z.infer<typeof PostgresMigrationLedgerSchema>;
