import { strict as assert } from "node:assert";
import { createHash, randomUUID } from "node:crypto";
import { OfflinePostgres, PostgresFailure, PostgresLimit } from "@titan/constants";
import { all } from "@titan/core";
import { PostgresDatabase } from "@titan/postgres";
import { waitUntil } from "@titan/test-framework";
import type { AsyncTask } from "@titan/types";

function plan(...sources: string[]) {
  return sources.map((sql, index) => ({
    version: index + 1,
    digest: createHash("sha256").update(sql).digest("hex"),
    sql,
  }));
}

const schema = "CREATE TABLE migration_example (value integer PRIMARY KEY)";
const row = "INSERT INTO migration_example VALUES (7)";

async function fixture(
  action: (owner: PostgresDatabase, inspect: Bun.SQL, url: string) => Promise<void>,
) {
  const control = new Bun.SQL(OfflinePostgres.Url, { max: 1 });
  const name = `case_${randomUUID().replaceAll("-", "")}`;
  await control.unsafe(`CREATE DATABASE "${name}"`);
  const url = new URL(OfflinePostgres.Url);
  url.pathname = name;
  const owner = new PostgresDatabase({ url: url.href });
  const inspect = new Bun.SQL(url.href, { max: 1 });
  try {
    assert.equal(await owner.ready(), false);
    await action(owner, inspect, url.href);
  } finally {
    await owner.close();
    await inspect.close();
    await control.unsafe(`DROP DATABASE "${name}" WITH (FORCE)`);
    await control.close();
  }
  return true;
}

async function unchanged(inspect: Bun.SQL) {
  const result = await inspect.unsafe(
    "SELECT to_regclass('migration_example') AS product, to_regclass('titan_control.migrations') AS journal",
  );
  assert.equal(result[0].product, null);
  assert.equal(result[0].journal, null);
}

async function sleeping(inspect: Bun.SQL) {
  assert.ok(
    await waitUntil(async () => {
      const result = await inspect.unsafe(
        "SELECT count(*)::integer AS count FROM pg_stat_activity WHERE datname=current_database() AND wait_event='PgSleep'",
      );
      return result[0].count === 1;
    }, 200),
  );
}

async function journalFailure(owner: PostgresDatabase, inspect: Bun.SQL, mode: string) {
  const migrations = plan(schema, row);
  assert.equal(await owner.migrate(migrations), 2);
  if (mode === "gap") await inspect.unsafe("DELETE FROM titan_control.migrations WHERE version=1");
  if (mode === "newer")
    await inspect.unsafe(
      "INSERT INTO titan_control.migrations(version,digest) VALUES (3,repeat('a',64))",
    );
  if (mode === "readiness")
    await inspect.unsafe(
      "UPDATE titan_control.migrations SET digest=repeat('b',64) WHERE version=1",
    );
  if (mode !== "changed") assert.equal(await owner.ready(), false);
  const input = mode === "changed" ? plan(`${schema}; SELECT 1`, row) : migrations;
  await assert.rejects(() => owner.migrate(input), { code: PostgresFailure.MigrationHistory });
  assert.equal(await owner.ready(), false);
  assert.equal(
    (await inspect.unsafe("SELECT count(*)::integer AS count FROM migration_example"))[0].count,
    1,
  );
}

async function refusedTransaction(owner: PostgresDatabase, inspect: Bun.SQL, mode: string) {
  const refused =
    mode === "commit"
      ? "COMMIT"
      : mode === "rollback"
        ? "ROLLBACK"
        : "SELECT missing_migration_function()";
  await assert.rejects(() => owner.migrate(plan(schema, refused)), {
    code: PostgresFailure.MigrationFailed,
  });
  assert.equal(await owner.ready(), false);
  await unchanged(inspect);
  assert.equal(await owner.migrate(plan(schema, row)), 2);
  assert.equal(await owner.ready(), true);
}

export function postgresMigration(mode: string) {
  return fixture(async (owner, inspect, url) => {
    if (mode === "locked") {
      await owner.migrate(plan(schema));
      assert.equal(await owner.ready(), true);
      await inspect.begin(async (transaction) => {
        await transaction.unsafe("LOCK TABLE titan_control.migrations IN ACCESS EXCLUSIVE MODE");
        const start = performance.now();
        assert.equal(await owner.ready(), false);
        assert.ok(performance.now() - start < 5000);
      });
      assert.equal(await owner.ready(), true);
      return;
    }
    if (["changed", "gap", "newer", "readiness"].includes(mode))
      return journalFailure(owner, inspect, mode);
    if (["commit", "rollback", "statement"].includes(mode))
      return refusedTransaction(owner, inspect, mode);
    if (mode === "empty") {
      assert.equal(await owner.migrate([]), 0);
      assert.equal(await owner.ready(), true);
      return;
    }
    if (mode === "terminate") {
      const interrupted = assert.rejects(owner.migrate(plan(`${schema}; SELECT pg_sleep(10)`)), {
        code: PostgresFailure.MigrationFailed,
      });
      await sleeping(inspect);
      await inspect.unsafe(
        "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=current_database() AND wait_event='PgSleep'",
      );
      await interrupted;
      await unchanged(inspect);
    }
    if (mode === "append") assert.equal(await owner.migrate(plan(schema)), 1);
    const second = new PostgresDatabase({ url });
    try {
      if (mode === "concurrent") {
        const counts = await all([
          () => owner.migrate(plan(schema, row)),
          () => second.migrate(plan(schema, row)),
        ]);
        assert.deepEqual(counts.toSorted(), [0, 2]);
      } else {
        assert.equal(await owner.migrate(plan(schema, row)), mode === "append" ? 1 : 2);
      }
      assert.equal(await owner.ready(), true);
      if (mode === "restart") await owner.close();
      assert.equal(await second.migrate(plan(schema, row)), 0);
      assert.equal(await second.ready(), true);
      assert.deepEqual(
        [...(await inspect.unsafe("SELECT value FROM migration_example"))],
        [{ value: 7 }],
      );
    } finally {
      await second.close();
    }
  });
}

async function refused(action: AsyncTask<unknown>, code: string) {
  await assert.rejects(action, { code });
}

export async function postgresOwner(mode: string) {
  if (mode === "busy")
    return fixture(async (owner, inspect) => {
      const migration = owner.migrate(plan("SELECT pg_sleep(0.2)"));
      await sleeping(inspect);
      await refused(() => owner.migrate([]), PostgresFailure.Busy);
      assert.equal(await owner.ready(), false);
      await migration;
      assert.equal(await owner.ready(), true);
    });
  if (mode === "url") {
    assert.throws(() => new PostgresDatabase({ url: "sqlite://forbidden" }));
    return true;
  }
  const owner = new PostgresDatabase({ url: "postgres://unavailable@127.0.0.1:1/unreachable" });
  try {
    if (mode === "digest")
      await refused(
        () => owner.migrate([{ ...plan("SELECT 1")[0], digest: "0".repeat(64) }]),
        PostgresFailure.MigrationSource,
      );
    if (mode === "versions")
      await assert.rejects(() => owner.migrate([{ ...plan("SELECT 1")[0], version: 2 }]), {
        name: "ZodError",
      });
    if (mode === "bytes")
      await assert.rejects(() => owner.migrate(plan("é".repeat(PostgresLimit.MigrationBytes))), {
        name: "ZodError",
      });
    assert.equal(await owner.ready(), false);
    if (mode.startsWith("close")) await owner.close();
    if (mode === "closed-migrate") await refused(() => owner.migrate([]), PostgresFailure.Closed);
    assert.equal(await owner.ready(), false);
    return true;
  } finally {
    await owner.close();
  }
}
