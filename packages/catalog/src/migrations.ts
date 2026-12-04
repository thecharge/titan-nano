import {
  AdmissionSql,
  CatalogSql,
  DatabaseSchema,
  ErrorCode,
  RunSql,
  SettingsSql,
} from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import { type Database, DatabaseMigrationRowsSchema } from "@titan/types";
import { CatalogError, digest } from "./validation.ts";

export async function initializeCatalog(database: Database): Promise<void> {
  const changes = [DatabaseSchema, SettingsSql.schema, RunSql.schema, AdmissionSql.schema];
  await database.begin(async (transaction) => {
    await transaction.unsafe(CatalogSql.migrationTimeouts);
    await transaction.unsafe(CatalogSql.migrationLock);
    await transaction.unsafe(CatalogSql.migrationSchema);
    const saved = DatabaseMigrationRowsSchema.parse(
      await transaction.unsafe(CatalogSql.migrationRead, [changes.length + 1]),
    );
    if (
      saved.length > changes.length ||
      saved.some((row, index) => row.version !== index + 1 || row.digest !== digest(changes[index]))
    )
      throw new CatalogError(ErrorCode.dependencies, CatalogMessages.migrationHistory);
    for (const [index, source] of changes.slice(saved.length).entries()) {
      await transaction.unsafe(source);
      await transaction.unsafe(CatalogSql.migrationSave, [
        saved.length + index + 1,
        digest(source),
      ]);
    }
  });
}
