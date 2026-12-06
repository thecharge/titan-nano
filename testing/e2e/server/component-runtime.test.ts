import { expect, test } from "bun:test";
import {
  componentRoutingAndFaultIsolationJourney,
  legacyImportAndMultiplayerCsvJourney,
} from "../../factories/component-runtime.ts";

test("delivers component discovery, route invocation, replay deduplication, lost-reply reconciliation, and circuit isolation", async () => {
  expect(await componentRoutingAndFaultIsolationJourney()).toEqual({
    redactedSecretCount: 1,
    notCompDiscover: "INVALID_INPUT",
    notCompInvoke: "INVALID_INPUT",
    unknownRoute: "INVALID_INPUT",
    okState: "completed",
    replaySame: true,
    noDuplicateDispatch: true,
    digestConflict: "REVISION_CONFLICT",
    lostState: "uncertain",
    outsiderRecover: "ACCESS_DENIED",
    reconciledState: "completed",
    recReplaySame: true,
    reconcileNonUncertain: "REVISION_CONFLICT",
    circuitBlocked: "REVISION_CONFLICT",
    unrelatedScriptOutput: "SCRIPT:isolated-ok",
    stdioFailState: "failed",
    retriedAttempts: 2,
    retryCompletedBlocked: "REVISION_CONFLICT",
    cancelledState: "cancelled",
    afterResetState: "completed",
    deadFailState: "failed",
    staleRecover: "REVISION_CONFLICT",
    missingRecover: "NOT_FOUND",
    jobsCount: 5,
  });
});

test("delivers preview-first legacy import resume and three-person multiplayer CSV importer journey with independent falsification", async () => {
  expect(await legacyImportAndMultiplayerCsvJourney()).toEqual({
    previewNewerCompatible: false,
    applyNewerBlocked: "REVISION_CONFLICT",
    dupPreviewCount: 1,
    dupApplyBlocked: "INVALID_INPUT",
    firstImported: 1,
    resumePreviewPending: 1,
    resumeImported: 1,
    resumeSkipped: 1,
    challengerBlockedPrivate: "NOT_FOUND",
    csvParsedName: "Ada, Lovelace",
    selfReviewIndependent: false,
    peerReviewIndependent: true,
    acceptedState: "accepted",
    releasedState: "verified",
  });
});
