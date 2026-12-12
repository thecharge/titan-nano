import { expect, test } from "bun:test";
import { authenticatedReview } from "../../factories/authenticated-falsification.ts";
import {
  arbitrationEdgeRefusals,
  cancelAcceptedStepRun,
  competingArbitrationDecisions,
  falsificationDashboardJourney,
  falsificationLifecycleJourney,
  helperRequestExpiredAndEdges,
  helperRequestRecovery,
  roundBudgetExhaustion,
  workflowSelfFalsificationRefusal,
} from "../../factories/falsification.ts";

test.each(["ES256", "RS256"])(
  "delivers authenticated reviewer verdicts live and after reconnect: %s",
  async (algorithm) => {
    expect(await authenticatedReview("independent", algorithm)).toEqual({
      independent: true,
      action: "runs.challenge",
      eventMatches: true,
      replayMatches: true,
      digestMatches: true,
      reviewerMatches: true,
    });
  },
);

test.each([
  ["same-account", "ACCESS_DENIED"],
  ["wrong-digest", "REVISION_CONFLICT"],
])("refuses an invalid authenticated reviewer verdict: %s", async (mode, code) => {
  expect(await authenticatedReview(mode, "ES256")).toMatchObject({
    independent: mode !== "same-account",
    error: expect.stringContaining(code),
    events: 0,
  });
});

test.each(["pinned", "flag"])(
  "enforces falsification, correction rounds, and Titan arbitration: %s",
  async (mode) => {
    expect(await falsificationLifecycleJourney(mode)).toEqual({
      downstreamBlocked: "REVISION_CONFLICT",
      selfBypass: "ACCESS_DENIED",
      missingCounterexample: "INVALID_INPUT",
      stateAfterRefute: "revising",
      bypassRefuted: "REVISION_CONFLICT",
      digestChanged: true,
      staleDigestRejected: "REVISION_CONFLICT",
      peerArbitrateDenied: "ACCESS_DENIED",
      runAcceptTooEarly: "REVISION_CONFLICT",
      finalState: "accepted",
      publicationState: "pending_authority",
      challengeCount: 3,
    });
  },
);

test.each(["step", "run"])(
  "blocks unresolved work at the round limit and supports recalibration: %s",
  async (mode) => {
    expect(await roundBudgetExhaustion(mode)).toEqual({
      exhaustedRunState: "blocked",
      exhaustedStepState: "blocked",
      acceptBlocked: "REVISION_CONFLICT",
      revisedRunState: "running",
      revisedStepState: "revising",
      blockedState: "blocked",
    });
  },
);

test.each(["peer", "default-owner"])(
  "recovers waiting helper requests across restart and deduplicates replies: %s",
  async (mode) => {
    expect(await helperRequestRecovery(mode)).toEqual({
      waitingState: "waiting",
      wrongResponder: "ACCESS_DENIED",
      resumedState: "revising",
      replayedRevision: true,
      answerSaved: "Keep 60 seconds.",
    });
  },
);

test.each(["not-waiting", "unknown-request", "expired"])(
  "rejects invalid or expired helper request answers: %s",
  async (mode) => {
    expect(await helperRequestExpiredAndEdges(mode)).toBe("REVISION_CONFLICT");
  },
);

test.each([
  "missing-step-challenge",
  "revise-without-step",
  "revise-queued-step",
  "challenge-limit",
  "arbitration-limit",
  "request-limit",
])("enforces challenge, arbitration, and request bounds: %s", async (mode) => {
  expect(await arbitrationEdgeRefusals(mode)).toBe("REVISION_CONFLICT");
});

test.each(["first", "second"])(
  "completes helper request, independent challenge, and delivery acceptance in the dashboard: %s",
  async (mode) => {
    expect(await falsificationDashboardJourney(mode)).toEqual({
      askStatus: 303,
      hasAnswerForm: true,
      answerStatus: 303,
      hasChallengeForm: true,
      challengeStatus: 303,
      stepAcceptStatus: 303,
      hasAcceptRunForm: true,
      runAcceptStatus: 303,
      hasDeliveryPacket: true,
      hasAudit: true,
    });
  },
);

test.each(["self", "duplicate"])(
  "rejects self-falsification and duplicate challengers in workflows: %s",
  async (mode) => {
    expect(await workflowSelfFalsificationRefusal(mode)).toBe("INVALID_DEPENDENCIES");
  },
);

test.each(["pinned", "flag"])(
  "preserves accepted steps while cancelling queued work: %s",
  async (mode) => {
    expect(await cancelAcceptedStepRun(mode)).toEqual({
      runState: "cancelled",
      firstStepState: "accepted",
      secondStepState: "cancelled",
      expectedCancelled: "cancelled",
    });
  },
);

test.each(["pinned", "flag"])(
  "admits exactly one competing arbitration decision at the current revision: %s",
  async (mode) => {
    expect(await competingArbitrationDecisions(mode)).toEqual({
      winners: 1,
      conflicts: 1,
      arbitrations: 1,
    });
  },
);
