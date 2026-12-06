import { expect, test } from "bun:test";
import {
  campaignLifecycleJourney,
  campaignStopAndErrors,
  channelsAndBoardsJourney,
  nativeSpecDeliveryJourney,
  replayAndConflictGuards,
  workspaceDashboardJourney,
} from "../../factories/workspace-delivery.ts";

test.each(["settle", "release"])(
  "delivers aligned campaigns, atomic budget reservations, pause/resume, and evidence decisions: %s",
  async (mode) => {
    expect(await campaignLifecycleJourney(mode)).toEqual({
      replayedSame: true,
      draftReserve: "REVISION_CONFLICT",
      competingWinners: 1,
      overBudget: "REVISION_CONFLICT",
      pausedReserve: "REVISION_CONFLICT",
      reconciledReserved: 0,
      resetToDraft: true,
      failedCheckBlocked: "REVISION_CONFLICT",
      selfReviewBlocked: "REVISION_CONFLICT",
      peerDecideDenied: "ACCESS_DENIED",
      finalState: "accepted",
      publicationState: "pending_authority",
      listedCount: 1,
      outsiderHidden: "NOT_FOUND",
    });
  },
);

test.each(["first", "second"])(
  "enforces campaign stop, budget floor, and replay conflict guards: %s",
  async (mode) => {
    expect(await campaignStopAndErrors(mode)).toEqual({
      activeResumeConflict: "REVISION_CONFLICT",
      badReserve: "REVISION_CONFLICT",
      shrinkBudgetConflict: "REVISION_CONFLICT",
      stoppedState: "stopped",
      replayedRevision: true,
      conflictReplay: "REVISION_CONFLICT",
      stoppedUpdate: "REVISION_CONFLICT",
      stoppedApprove: "REVISION_CONFLICT",
      stoppedControl: "REVISION_CONFLICT",
      stoppedDecide: "REVISION_CONFLICT",
    });
  },
);

test.each([
  { mode: "resolved", confirmedState: "resolved", finalSpecState: "superseded" },
  { mode: "open", confirmedState: "open", finalSpecState: "archived" },
])(
  "delivers native specs, backlog priorities, evidence releases, and incident recovery: $mode",
  async ({ mode, confirmedState, finalSpecState }) => {
    expect(await nativeSpecDeliveryJourney(mode)).toEqual({
      unapprovedBacklog: "REVISION_CONFLICT",
      unapprovedRelease: "REVISION_CONFLICT",
      competingWinners: 1,
      blockedHighPriority: "blocked",
      runningPreserved: "running",
      unblockedState: "running",
      incompleteRelease: "REVISION_CONFLICT",
      releasePub: "pending_authority",
      uncertainState: "uncertain",
      confirmedState,
      criteriaResetState: "draft",
      allBacklogStale: true,
      traceReleases: 1,
      traceIncidents: 2,
      specsListed: 1,
      finalSpecState,
    });
  },
);

test.each(["first", "second"])(
  "delivers scoped channels, ordered replay, read receipts, and versioned problem boards: %s",
  async (mode) => {
    expect(await channelsAndBoardsJourney(mode)).toEqual({
      replayedCount: 1,
      replayedBody: "Found duplicate row edge case.",
      outsiderHidden: "NOT_FOUND",
      ackReviewAccepted: false,
      concurrentWinners: 1,
      selfRenameIndependent: false,
      peerDisputeIndependent: true,
      boardsListed: 1,
      outsiderBoardHidden: "NOT_FOUND",
    });
  },
);

test.each(["first", "second"])(
  "renders and creates campaigns, native specs, and problem boards in the dashboard: %s",
  async (mode) => {
    expect(await workspaceDashboardJourney(mode)).toEqual({
      campaignStatus: 303,
      campaignShown: true,
      specStatus: 303,
      specShown: true,
      boardStatus: 303,
      boardShown: true,
      listsLoaded: true,
      dupStatus: 400,
    });
  },
);

test.each(["first", "second"])(
  "enforces replay idempotency and stale revision conflicts for specs and spaces: %s",
  async (mode) => {
    expect(await replayAndConflictGuards(mode)).toEqual({
      specReplayed: true,
      specReplayConflict: "REVISION_CONFLICT",
      staleTransition: "REVISION_CONFLICT",
      stalePriority: "REVISION_CONFLICT",
      chanReplayed: true,
      chanReplayConflict: "REVISION_CONFLICT",
    });
  },
);
