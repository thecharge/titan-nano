import { mapCapped } from "@titan/streams";
import { SQL } from "bun";
import { FixtureDatabase } from "./catalog.ts";

export async function postgresPipeline(marker: string, fault = "") {
  const database = new SQL(FixtureDatabase.url, { max: 1, connectionTimeout: 5 });
  try {
    await database.unsafe("SELECT $1::text AS marker", ["warm"]);
    const queries = [
      database.unsafe("SELECT $1::text AS marker", [`${marker}-before`]),
      database.unsafe(
        fault === "division"
          ? "SELECT 1 / 0 AS invalid"
          : fault === "column"
            ? "SELECT titan_missing_pipeline_column"
            : "SELECT $1::text AS marker, $2::integer AS sequence",
        fault ? [] : [marker, 1],
      ),
      database.unsafe("SELECT $1::text AS marker", [`${marker}-after`]),
    ];
    const results = await mapCapped(queries, 3, async (query) => {
      try {
        return { rows: [...(await query)], error: null };
      } catch (error) {
        return { rows: [], error: error instanceof Error ? Reflect.get(error, "errno") : null };
      }
    });
    const recovered = await database.unsafe("SELECT $1::text AS marker", [marker]);
    return { results, recovered: [...recovered] };
  } finally {
    await database.close({ timeout: 1 });
  }
}
