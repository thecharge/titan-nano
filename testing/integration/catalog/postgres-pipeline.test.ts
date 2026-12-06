import { expect, test } from "bun:test";
import { postgresPipeline } from "../../factories/postgres-pipeline.ts";

test.each(["first-user", "second-user"])(
  "keeps each pipelined PostgreSQL result with its query: %s",
  async (marker) => {
    const result = await postgresPipeline(marker);
    expect(result.results).toEqual([
      { rows: [{ marker: `${marker}-before` }], error: null },
      { rows: [{ marker, sequence: 1 }], error: null },
      { rows: [{ marker: `${marker}-after` }], error: null },
    ]);
    expect(result.recovered).toEqual([{ marker }]);
  },
);

test.each([
  { fault: "division", code: "22012" },
  { fault: "column", code: "42703" },
])("keeps a failed pipelined query separate: $fault", async ({ fault, code }) => {
  const result = await postgresPipeline("private-user", fault);
  expect(result.results).toEqual([
    { rows: [{ marker: "private-user-before" }], error: null },
    { rows: [], error: code },
    { rows: [{ marker: "private-user-after" }], error: null },
  ]);
  expect(result.recovered).toEqual([{ marker: "private-user" }]);
});
