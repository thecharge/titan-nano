import { expect, test } from "bun:test";
import {
  wave11BackupRestoreAndProviderMockJourney,
  wave11ComponentRecoveryFormalAndTraceJourney,
  wave11PrivateNpmRegistryAndPromotionJourney,
} from "../../factories/wave11-qualification.ts";

test("packs, scans, publishes, verifies SHA-512 integrity in a private local npm registry, and gates external promotion on authorization and digest", async () => {
  const result = await wave11PrivateNpmRegistryAndPromotionJourney();
  expect(result.cleanHasSecret).toBe(false);
  expect(result.seededSecretDetected).toBe(true);
  expect(result.publishStatus).toBe(200);
  expect(result.integrityMatches).toBe(true);
  expect(result.unapprovedBlocked).toBe(true);
  expect(result.tamperedBlocked).toBe(true);
  expect(result.approvedPromoted).toBe(true);
}, 30000);

test("rehearses hosted backup/restore integrity and runs local mock provider journeys with drift detection and external-host refusal", async () => {
  const result = await wave11BackupRestoreAndProviderMockJourney();
  expect(result.backupDigestLength).toBe(64);
  expect(result.restoredRunMatches).toBe(true);
  expect(result.mockDispatchSucceeded).toBe(true);
  expect(result.driftDetected).toBe(true);
  expect(result.externalBlockedCode).toBe("ACCESS_DENIED");
}, 30000);

test("verifies component recovery Dafny model with broken counterexamples and measures live component recovery without data loss", async () => {
  const result = await wave11ComponentRecoveryFormalAndTraceJourney();
  expect(result.hasDafnyBinary).toBe(true);
  expect(result.verifiedComponents).toBe(true);
  expect(result.brokenCircuitRejected).toBe(true);
  expect(result.brokenUncertainRejected).toBe(true);
  expect(result.liveCallSucceeded).toBe(true);
  expect(result.recoveryElapsedBounded).toBe(true);
}, 120000);
