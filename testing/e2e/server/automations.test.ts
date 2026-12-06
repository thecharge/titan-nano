import { expect, test } from "bun:test";
import {
  automationAuthoringAndActivationJourney,
  automationDashboardJourney,
  emulationAndRunLifecycleJourney,
  scheduleAdmissionAndSignalsJourney,
  scheduleClockUnitCases,
} from "../../factories/automations.ts";

test("verifies standard 5-field cron, intervals, one-time dates, time zones, and DST policies", () => {
  expect(scheduleClockUnitCases()).toEqual({
    weekdayInstants: [
      "2026-06-05T09:00:00.000Z",
      "2026-06-08T09:00:00.000Z",
      "2026-06-09T09:00:00.000Z",
    ],
    weekdayProfile: "standard-5-field",
    dstRepeatSecondAdj: "repeated",
    dstRepeatFirstSkippedSecond: true,
    dstSpringShiftAdj: "shifted",
    dstSpringSkipNextDay: true,
    intervalCount: 2,
    onceFutureCount: 1,
    oncePastCount: 0,
    steppedCount: 3,
    badZone: "INVALID_INPUT",
    badExtension: "INVALID_INPUT",
    badSixFields: "INVALID_INPUT",
    badRange: "INVALID_INPUT",
    badStep: "INVALID_INPUT",
    badSlashes: "INVALID_INPUT",
    badDashes: "INVALID_INPUT",
    missingCron: "INVALID_INPUT",
    badInterval: "INVALID_INPUT",
    badOnce: "INVALID_INPUT",
    badFromUtc: "INVALID_INPUT",
  });
});

test("delivers versioned automation authoring, copying, scope isolation, and separate activation", async () => {
  expect(await automationAuthoringAndActivationJourney()).toEqual({
    initialDisabled: true,
    createReplaySame: true,
    copiedSourceIdMatches: true,
    copyReplaySame: true,
    outsiderRead: "ACCESS_DENIED",
    readerActivate: "ACCESS_DENIED",
    missingToolActivate: "REVISION_CONFLICT",
    futureRevActivate: "REVISION_CONFLICT",
    activatedEnabled: true,
    actReplaySame: true,
    revisedKeepsActiveV1: true,
    updReplaySame: true,
    staleUpdate: "REVISION_CONFLICT",
    listedOwnerCount: 1,
    listedOutsiderCount: 0,
    readPeerMatches: true,
    disabledNow: true,
  });
});

test("delivers independent schedules, bounded catch-up admission, signal deduplication, and injection guards", async () => {
  expect(await scheduleAdmissionAndSignalsJourney()).toEqual({
    activatedRev: 1,
    morningReplaySame: true,
    enableBeforeAuto: "REVISION_CONFLICT",
    signalBeforeActive: "REVISION_CONFLICT",
    morningUpdReplaySame: true,
    staleScheduleUpd: "REVISION_CONFLICT",
    ctrlReplaySame: true,
    staleOwnerAdmit: "REVISION_CONFLICT",
    admittedBoundedCount: 5,
    admittedBoundedSkipped: 1,
    admitReplaySame: true,
    admittedSkipCount: 0,
    admittedCatchOneCount: 1,
    admitDisabled: "REVISION_CONFLICT",
    forgedSig: "ACCESS_DENIED",
    revokedGrant: "ACCESS_DENIED",
    loopExceeded: "REVISION_CONFLICT",
    injectedEmail: "ACCESS_DENIED",
    receiptAdmitted: true,
    receiptReplaySameRun: true,
    changedEvent: "REVISION_CONFLICT",
    previewCount: 2,
    scheduleListCount: 3,
    outsiderScheduleListCount: 0,
  });
});

test("delivers preview, bounded emulation, live test grants, lease fencing, and uncertain effect reconciliation", async () => {
  expect(await emulationAndRunLifecycleJourney()).toEqual({
    previewUpcoming: 3,
    emuOkSucceeded: true,
    emuFailSucceeded: false,
    emuMissingTools: ["harness"],
    emuEscape: "ACCESS_DENIED",
    liveDenied: "ACCESS_DENIED",
    liveOkNonEmulated: true,
    stillDisabledAfterEmulation: true,
    sigAdmitted: true,
    outsiderRunsCount: 0,
    staleLease: "REVISION_CONFLICT",
    uncertainFlag: true,
    uncertainReplaySame: true,
    blindRetryBlocked: "REVISION_CONFLICT",
    reconciledAttempts: 2,
    reconciledUncertainCleared: true,
    exhaustedRetry: "REVISION_CONFLICT",
    finalState: "completed",
    finalOutput: "Verified summary delivered",
    missingAuto: "NOT_FOUND",
    missingSchedule: "NOT_FOUND",
    missingRun: "NOT_FOUND",
    digestConflict: "REVISION_CONFLICT",
  });
});

test("renders and creates automations with live status in the dashboard", async () => {
  expect(await automationDashboardJourney()).toEqual({
    emptyOk: true,
    createStatus: 303,
    draftDetailShown: true,
    enabledDetailShown: true,
  });
});
