import { expect, test } from "bun:test";
import {
  accessMutationCommand,
  mutationCommand,
  stageMutationGuide,
} from "../../factories/mutation.ts";

let accessChecked = false;
test("checks request access mutations through the public command", async () => {
  const result = await accessMutationCommand();
  expect(result.actual).toEqual(result.expected);
  accessChecked = true;
}, 90000);

test("runs dashboard mutations through the public command and generates its guide", async () => {
  expect(accessChecked).toBe(true);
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
