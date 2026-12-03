import { createHash } from "node:crypto";
import {
  FileEncoding,
  HashAlgorithm,
  PostgresConnection,
  PostgresFailure,
  PostgresLimit,
  PostgresMigrationSql,
} from "@titan/constants";
import { OperationalError } from "@titan/errors";
import { PostgresMessage } from "@titan/messages";
import {
  type PostgresMigrationLedger,
  PostgresMigrationLedgerSchema,
  type PostgresMigrationPlan,
  PostgresMigrationPlanSchema,
  PostgresOptionsSchema,
} from "@titan/types";

function checkedPlan(input: unknown): PostgresMigrationPlan {
  const plan = PostgresMigrationPlanSchema.parse(input);
  for (const migration of plan) {
    const digest = createHash(HashAlgorithm.Sha256).update(migration.sql).digest(FileEncoding.Hex);
    if (digest !== migration.digest)
      throw new OperationalError(PostgresFailure.MigrationSource, PostgresMessage.MigrationSource);
  }
  return plan;
}

function pending(plan: PostgresMigrationPlan, ledger: PostgresMigrationLedger) {
  const matches = ledger.every(
    (entry, index) => entry.version === index + 1 && plan[index]?.digest === entry.digest,
  );
  if (!matches)
    throw new OperationalError(PostgresFailure.MigrationHistory, PostgresMessage.MigrationHistory);
  return plan.slice(ledger.length);
}

export class PostgresDatabase {
  private options;
  private client: Bun.SQL | undefined;
  private closed = false;
  private migrated = false;
  private migrating = false;
  private plan: PostgresMigrationPlan = [];

  constructor(input: unknown) {
    this.options = PostgresOptionsSchema.parse(input);
  }

  private connection(): Bun.SQL {
    if (this.closed) throw new OperationalError(PostgresFailure.Closed, PostgresMessage.Closed);
    this.client ??= new Bun.SQL(this.options.url, {
      adapter: PostgresConnection.Adapter,
      max: PostgresLimit.Connections,
      connectionTimeout: PostgresLimit.ConnectionSeconds,
      idleTimeout: PostgresLimit.IdleSeconds,
      maxLifetime: PostgresLimit.LifetimeSeconds,
    });
    return this.client;
  }

  async migrate(input: unknown): Promise<number> {
    if (this.migrating) throw new OperationalError(PostgresFailure.Busy, PostgresMessage.Busy);
    this.migrated = false;
    const plan = checkedPlan(input);
    const client = this.connection();
    this.migrating = true;
    try {
      const applied = await client.begin(async (transaction) => {
        await transaction.unsafe(PostgresMigrationSql.Timeout);
        await transaction.unsafe(PostgresMigrationSql.LockTimeout);
        await transaction.unsafe(PostgresMigrationSql.Lock);
        await transaction.unsafe(PostgresMigrationSql.Schema);
        await transaction.unsafe(PostgresMigrationSql.Ledger);
        await transaction.unsafe(PostgresMigrationSql.Executor);
        await transaction.unsafe(PostgresMigrationSql.ExecutorPrivate);
        const ledger = PostgresMigrationLedgerSchema.parse(
          await transaction.unsafe(PostgresMigrationSql.Read),
        );
        const migrations = pending(plan, ledger);
        for (const migration of migrations) {
          await transaction.unsafe(PostgresMigrationSql.Execute, [migration.sql]);
          await transaction.unsafe(PostgresMigrationSql.Insert, [
            migration.version,
            migration.digest,
          ]);
        }
        return migrations.length;
      });
      this.migrated = true;
      this.plan = plan;
      return applied;
    } catch (error) {
      if (error instanceof OperationalError) throw error;
      throw new OperationalError(PostgresFailure.MigrationFailed, PostgresMessage.MigrationFailed);
    } finally {
      this.migrating = false;
    }
  }

  async ready(): Promise<boolean> {
    if (this.closed || !this.migrated || this.migrating) return false;
    try {
      const ledger = await this.connection().begin(async (transaction) => {
        await transaction.unsafe(PostgresMigrationSql.ReadinessTimeout);
        return PostgresMigrationLedgerSchema.parse(
          await transaction.unsafe(PostgresMigrationSql.Read),
        );
      });
      return (
        this.migrated && !this.closed && !this.migrating && pending(this.plan, ledger).length === 0
      );
    } catch {
      return false;
    }
  }

  async close(): Promise<void> {
    this.closed = true;
    await this.client?.close({ timeout: PostgresLimit.CloseSeconds });
    this.client = undefined;
  }
}
