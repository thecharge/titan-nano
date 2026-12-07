import { CatalogSql, DatabaseChanges, DatabaseExpandOnly, ErrorCode } from "@titan/constants";
import { CatalogMessages } from "@titan/messages";
import {
  type Database,
  DatabaseMigrationRowsSchema,
  DatabaseReaderRowsSchema,
  type Transaction,
} from "@titan/types";
import { CatalogError, digest } from "./validation.ts";

export async function initializeCatalog(
  database: Database,
  changes: readonly string[] = DatabaseChanges,
  expandOnly: readonly number[] = DatabaseExpandOnly,
): Promise<void> {
  await database.begin(async (transaction) => {
    await transaction.unsafe(CatalogSql.migrationTimeouts);
    await transaction.unsafe(CatalogSql.migrationLock);
    await transaction.unsafe(CatalogSql.migrationSchema);
    await transaction.unsafe(CatalogSql.migrationReaderColumn);
    const saved = DatabaseMigrationRowsSchema.parse(
      await transaction.unsafe(CatalogSql.migrationRead, [changes.length + 1]),
    );
    const known = saved.slice(0, changes.length);
    if (
      known.some((row, index) => row.version !== index + 1 || row.digest !== digest(changes[index]))
    )
      throw new CatalogError(ErrorCode.dependencies, CatalogMessages.migrationHistory);
    if (saved.length > changes.length) {
      await requireCompatibleNewer(transaction, changes.length);
      return;
    }
    for (const [index, source] of changes.slice(saved.length).entries()) {
      const version = saved.length + index + 1;
      await transaction.unsafe(source);
      await transaction.unsafe(CatalogSql.migrationSave, [version, digest(source)]);
      if (expandOnly.includes(version))
        await transaction.unsafe(CatalogSql.migrationReaderSave, [version, version - 1]);
    }
  });
}

async function requireCompatibleNewer(transaction: Transaction, known: number): Promise<void> {
  const newer = DatabaseReaderRowsSchema.parse(
    await transaction.unsafe(CatalogSql.migrationNewer, [known]),
  );
  if (
    newer.some(
      (row, index) =>
        row.version !== known + index + 1 || row.reader_min === null || row.reader_min > known,
    )
  )
    throw new CatalogError(ErrorCode.dependencies, CatalogMessages.migrationHistory);
}
