import { expect, test } from "bun:test";
import { wave9FormalModelsAndCounterexamplesJourney } from "../../factories/wave9-formal.ts";

test("verifies coordination and automation Dafny models, catches broken variants, and enforces proof-bound workflow publication", async () => {
  const result = await wave9FormalModelsAndCounterexamplesJourney();
  expect(result.hasDafnyBinary).toBe(true);
  expect(result.coordinationHashLength).toBe(64);
  expect(result.automationsHashLength).toBe(64);
  expect(result.verifiedCoordination).toBe(true);
  expect(result.verifiedAutomations).toBe(true);
  expect(result.brokenFenceRejected).toBe(true);
  expect(result.brokenDuplicateRejected).toBe(true);
  expect(result.brokenBackupRejected).toBe(true);
  expect(result.publishedRevision).toBe(1);
  expect(result.stalePublishCode).toBe("REVISION_CONFLICT");
}, 120000);
