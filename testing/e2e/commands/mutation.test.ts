import { expect, test } from "bun:test";
import { mutationCommand, stageMutationGuide } from "../../factories/mutation.ts";

test("runs dashboard mutations through the public command and generates its guide", async () => {
  const result = await mutationCommand();
  expect(result.report.baseline).toBe("pass");
  expect(result.report.sourceHash).toBe(result.hash);
  expect(result.report.mutants).toEqual(result.expected);
  expect(result.runs.baseline).toBe("pass");
  expect(result.runs.sourceHash).toBe(result.runHash);
  expect(result.runs.mutants).toEqual(result.runExpected);
  expect(result.streams.baseline).toBe("pass");
  expect(result.streams.sourceHash).toBe(result.streamHash);
  expect(result.streams.mutants).toEqual(result.streamExpected);
  expect(result.templates.baseline).toBe("pass");
  expect(result.templates.sourceHash).toBe(result.templateHash);
  expect(result.templates.mutants).toEqual(result.templateExpected);
  expect(result.migrations.baseline).toBe("pass");
  expect(result.migrations.sourceHash).toBe(result.migrationHash);
  expect(result.migrations.mutants).toEqual(result.migrationExpected);
  expect(result.closedStreams.baseline).toBe("pass");
  expect(result.closedStreams.sourceHash).toBe(result.closedStreamHash);
  expect(result.closedStreams.mutants).toEqual(result.closedStreamExpected);
  await stageMutationGuide(result.hash);
}, 60000);
