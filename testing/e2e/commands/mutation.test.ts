import { expect, test } from "bun:test";
import {
  mutationCommand,
  mutationFailureCases,
  refusedMutationCommand,
  selectedMutationCommand,
  stageMutationGuide,
} from "../../factories/mutation.ts";

let accessChecked = false;
let parallelChecked = false;
let documentationChecked = false;
let writersChecked = false;
let telemetryChecked = false;
let refusedChecked = 0;
test.each(mutationFailureCases)(
  "refuses invalid mutation scoring: $mode",
  async (fixture) => {
    const result = await refusedMutationCommand(fixture.mode);
    expect(result.exit).toBe(1);
    expect(result.output).toContain(fixture.message);
    expect(result.report).toBe(fixture.report);
    expect(result.killed).toBe(0);
    expect(result.unchanged).toBe(true);
    refusedChecked++;
  },
  20000,
);
test("checks bounded work mutations through the public command", async () => {
  const result = await selectedMutationCommand("parallel-work");
  expect(result.actual).toEqual(result.expected);
  parallelChecked = true;
}, 90000);
test("checks writer grant mutations through the public command", async () => {
  const result = await selectedMutationCommand("item-writers");
  expect(result.actual).toEqual(result.expected);
  writersChecked = true;
}, 90000);
test("checks telemetry index mutations through the public command", async () => {
  const result = await selectedMutationCommand("telemetry-index");
  expect(result.actual).toEqual(result.expected);
  telemetryChecked = true;
}, 90000);
test("checks documentation package mutations through the public command", async () => {
  const result = await selectedMutationCommand("documentation-package");
  expect(result.actual).toEqual(result.expected);
  documentationChecked = true;
}, 90000);
test("checks request access mutations through the public command", async () => {
  const result = await selectedMutationCommand("request-access");
  expect(result.actual).toEqual(result.expected);
  accessChecked = true;
}, 90000);

test("runs dashboard mutations through the public command and generates its guide", async () => {
  expect(accessChecked).toBe(true);
  expect(parallelChecked).toBe(true);
  expect(documentationChecked).toBe(true);
  expect(writersChecked).toBe(true);
  expect(telemetryChecked).toBe(true);
  expect(refusedChecked).toBe(mutationFailureCases.length);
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
  expect(result.pipeline.baseline).toBe("pass");
  expect(result.pipeline.sourceHash).toBe(result.pipelineHash);
  expect(result.pipeline.mutants).toEqual(result.pipelineExpected);
  expect(result.streamAccess.baseline).toBe("pass");
  expect(result.streamAccess.sourceHash).toBe(result.streamAccessHash);
  expect(result.streamAccess.mutants).toEqual(result.streamAccessExpected);
  expect(result.admissionDispatch.baseline).toBe("pass");
  expect(result.admissionDispatch.sourceHash).toBe(result.admissionDispatchHash);
  expect(result.admissionDispatch.mutants).toEqual(result.admissionDispatchExpected);
  expect(result.admissionStore.baseline).toBe("pass");
  expect(result.admissionStore.sourceHash).toBe(result.admissionStoreHash);
  expect(result.admissionStore.mutants).toEqual(result.admissionStoreExpected);
  expect(result.discoveryAccess.baseline).toBe("pass");
  expect(result.discoveryAccess.sourceHash).toBe(result.discoveryAccessHash);
  expect(result.discoveryAccess.mutants).toEqual(result.discoveryAccessExpected);
  expect(result.people.baseline).toBe("pass");
  expect(result.people.sourceHash).toBe(result.peopleHash);
  expect(result.people.mutants).toEqual(result.peopleExpected);
  expect(result.accountTokens.baseline).toBe("pass");
  expect(result.accountTokens.sourceHash).toBe(result.accountTokenHash);
  expect(result.accountTokens.mutants).toEqual(result.accountTokenExpected);
  expect(result.ownerAccess.baseline).toBe("pass");
  expect(result.ownerAccess.sourceHash).toBe(result.ownerAccessHash);
  expect(result.ownerAccess.mutants).toEqual(result.ownerAccessExpected);
  await stageMutationGuide(result.hash);
}, 90000);
