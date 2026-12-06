import { expect, test } from "bun:test";
import {
  deadLetterReplayAndCauseLoopJourney,
  formalSolverAndScopedMergeJourney,
} from "../../factories/reliability.ts";

test("verifies formal constraints in an isolated subprocess, deduplicates by scope, and executes reversible merge plans", async () => {
  const result = await formalSolverAndScopedMergeJourney();
  expect(result.verifiedVerdict).toBe("verified");
  expect(result.verifiedIsolated).toBe(true);
  expect(result.contradictoryBaseVerdict).toBe("contradictory_base");
  expect(result.contradictoryCandidateVerdict).toBe("contradictory_candidate");
  expect(result.unsupportedQuantifierVerdict).toBe("unsupported_quantifier");
  expect(result.resourceLimitedVerdict).toBe("resource_limited");
  expect(result.timedOutVerdict).toBe("timed_out");
  expect(result.firstDeduplicated).toBe(false);
  expect(result.firstReplayMatches).toBe(true);
  expect(result.exactRetryDeduplicated).toBe(true);
  expect(result.exactRetrySameItem).toBe(true);
  expect(result.otherProjectDeduplicated).toBe(false);
  expect(result.otherProjectSeparateItem).toBe(true);
  expect(result.sameItemCode).toBe("REVISION_CONFLICT");
  expect(result.planReplayMatches).toBe(true);
  expect(result.planRetainedLinks).toBe(1);
  expect(result.prematureUndoCode).toBe("REVISION_CONFLICT");
  expect(result.appliedStatus).toBe("applied");
  expect(result.applyReplayMatches).toBe(true);
  expect(result.undoneStatus).toBe("undone");
  expect(result.missingPlanCode).toBe("NOT_FOUND");
  expect(result.digestMismatchCode).toBe("REVISION_CONFLICT");
}, 30000);

test("persists dead-letter job recovery with grant checks and enforces cross-server cause-chain loop limits", async () => {
  const result = await deadLetterReplayAndCauseLoopJourney();
  expect(result.attempt1State).toBe("retrying");
  expect(result.attempt1ReplayMatches).toBe(true);
  expect(result.attempt2State).toBe("dead_letter");
  expect(result.attempt2Attempts).toBe(2);
  expect(result.deniedReplayCode).toBe("ACCESS_DENIED");
  expect(result.staleReplayCode).toBe("REVISION_CONFLICT");
  expect(result.missingJobCode).toBe("NOT_FOUND");
  expect(result.replayedState).toBe("replayed");
  expect(result.replayedEffectKeyPreserved).toBe(true);
  expect(result.replayedIdempotentMatches).toBe(true);
  expect(result.succeededState).toBe("succeeded");
  expect(result.succeededLastError).toBeNull();
  expect(result.listedJobCount).toBe(2);
  expect(result.selfStep1Admitted).toBe(true);
  expect(result.selfStep1ReplayMatches).toBe(true);
  expect(result.selfLoopAdmitted).toBe(false);
  expect(result.selfLoopReason).toBe("loop_detected");
  expect(result.repeatLimitReason).toBe("repeat_exceeded");
  expect(result.crossServerLoopAdmitted).toBe(false);
  expect(result.crossServerLoopReason).toBe("loop_detected");
  expect(result.emulatedFlag).toBe(true);
  expect(result.emulatedReason).toBe("loop_detected");
  expect(result.depthLimitReason).toBe("depth_exceeded");
  expect(result.stepsLimitReason).toBe("steps_exceeded");
  expect(result.timeLimitReason).toBe("time_exceeded");
}, 30000);
