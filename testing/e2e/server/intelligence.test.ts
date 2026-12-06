import { expect, test } from "bun:test";
import {
  calibrationErrorGuards,
  calibrationLifecycleJourney,
  ingestionChecksUnitCases,
  ingestionEdgeAndConflictGuards,
  ingestionLifecycleJourney,
  intelligenceDashboardJourney,
  steeringLifecycleJourney,
} from "../../factories/intelligence.ts";

test("verifies source coverage, formal checks, mutant classification, and corroboration graphs", () => {
  expect(ingestionChecksUnitCases()).toEqual({
    omitted: ["before 2026-06-01"],
    formalOk: "passed",
    formalNone: "passed",
    formalQuant: "unsupported",
    formalBad: "inconsistent",
    batchShort: false,
    batchInvalid: false,
    batchOk: true,
    weakExcluded: 3,
    weakEquivalent: 1,
    weakUnassessed: true,
    killedCount: 1,
    killedUnassessed: false,
    copiedGroups: 2,
    copiedEligible: 2,
    retractedGroups: 1,
    retractedEligible: 1,
    retractedConflict: true,
  });
});

test("delivers source-grounded ingestion lifecycle, policy checks, corroboration, and retraction", async () => {
  expect(await ingestionLifecycleJourney()).toEqual({
    omitState: "quarantined",
    omitEvalCode: "REVISION_CONFLICT",
    replayedSame: true,
    contradictoryState: "quarantined",
    blockedBeforePass: "REVISION_CONFLICT",
    policyMismatch: "REVISION_CONFLICT",
    corroborationGroups: 2,
    publishedState: "trusted",
    trustedBeforeCount: 1,
    retractedCount: 2,
    retractReplaySame: true,
    afterRetractState: "stale",
    afterRetractGroups: 2,
    trustedAfterCount: 0,
  });
});

test("enforces ingestion replay, stale revision, contradicting review, and missing record guards", async () => {
  expect(await ingestionEdgeAndConflictGuards()).toEqual({
    evalReplayedSame: true,
    evalConflict: "REVISION_CONFLICT",
    evalDigestConflict: "REVISION_CONFLICT",
    pubReplayedSame: true,
    bridgedState: "stale",
    bridgedGroups: 1,
    contradictedState: "stale",
    corrReplayedSame: true,
    corrStale: "REVISION_CONFLICT",
    missingRead: "NOT_FOUND",
  });
});

test("delivers calibration datasets, contamination blocking, automatic gate release, drift, and adjudication", async () => {
  expect(await calibrationLifecycleJourney()).toEqual({
    initialMode: "advisory",
    saveReplayedSame: true,
    unmeasuredGate: "REVISION_CONFLICT",
    contaminated: true,
    contaminatedPassed: false,
    contaminatedGate: "REVISION_CONFLICT",
    cleanPassed: true,
    cleanEvalReplaySame: true,
    wrongDomain: "REVISION_CONFLICT",
    autoMode: "automatic",
    autoReplaySame: true,
    driftMode: "advisory",
    driftRecalibration: true,
    changedEvalBlocked: "REVISION_CONFLICT",
    silentLabelBlocked: "REVISION_CONFLICT",
    adjudicationCount: 1,
    readMatches: true,
    listedCount: 1,
  });
});

test("enforces calibration error, unknown case, rate calculation, and replay conflict guards", async () => {
  expect(await calibrationErrorGuards()).toEqual({
    unknownCase: "INVALID_INPUT",
    falseAcceptRate: 0.5,
    falseRejectRate: 0.5,
    staleEval: "REVISION_CONFLICT",
    stalePolicy: "REVISION_CONFLICT",
    noChangeRev: 3,
    staleSave: "REVISION_CONFLICT",
    missingRead: "NOT_FOUND",
    replayConflict: "REVISION_CONFLICT",
  });
});

test("delivers live steering, competing directive rejection, recalibration history, and disconnect safety", async () => {
  expect(await steeringLifecycleJourney()).toEqual({
    openReplaySame: true,
    outsiderDirect: "ACCESS_DENIED",
    outsiderInspect: "ACCESS_DENIED",
    redirectReplaySame: true,
    competingDirect: "REVISION_CONFLICT",
    agreementRevision: 2,
    approvalsStale: true,
    uncertainEffects: true,
    directiveCountPreserved: 2,
    staleAttemptAck: "REVISION_CONFLICT",
    ackReplaySame: true,
    finalDirectiveState: "applied",
    doubleApply: "REVISION_CONFLICT",
    listedCount: 1,
    missingInspect: "NOT_FOUND",
    digestConflict: "REVISION_CONFLICT",
  });
});

test("renders and submits source-grounded ingestion and live steering in the dashboard", async () => {
  expect(await intelligenceDashboardJourney()).toEqual({
    ingStatus: 303,
    ingShown: true,
    ingListOk: true,
    steerStatus: 303,
    steerShown: true,
    steerStaleShown: true,
    steerListOk: true,
  });
});
