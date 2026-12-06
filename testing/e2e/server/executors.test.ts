import { expect, test } from "bun:test";
import {
  connectedExecutorsAndClaimsJourney,
  executorGuardsAndReconciliationJourney,
} from "../../factories/executors.ts";

test("registers Codex and Claude executors, enforces file-claim locks and grants, saves checkpoints, and invalidates changed dependencies", async () => {
  const result = await connectedExecutorsAndClaimsJourney();
  expect(result.codexReplayMatches).toBe(true);
  expect(result.codexUpdatedRev).toBe(2);
  expect(result.absentState).toBe("queued");
  expect(result.absentClaimCode).toBe("ACCESS_DENIED");
  expect(result.wrongTargetCode).toBe("ACCESS_DENIED");
  expect(result.jobAReplayMatches).toBe(true);
  expect(result.missingCapCode).toBe("ACCESS_DENIED");
  expect(result.claimedAReplayMatches).toBe(true);
  expect(result.overlapCode).toBe("REVISION_CONFLICT");
  expect(result.checkpointText).toBe("step-1-tests-green");
  expect(result.checkpointReplayMatches).toBe(true);
  expect(result.completedState).toBe("completed");
  expect(result.completedReviewValid).toBe(true);
  expect(result.completedReplayMatches).toBe(true);
  expect(result.completedEvidenceCount).toBe(1);
  expect(result.invalidatedState).toBe("invalidated");
  expect(result.invalidatedReviewValid).toBe(false);
  expect(result.invalidatedDigestPreserved).toBe(true);
  expect(result.listedExecutors).toBe(3);
  expect(result.listedJobs).toBe(4);
}, 30000);

test("enforces lease fencing, budgets, shutdown uncertain preservation, expired-lease requeue, and reconnect delivery", async () => {
  const result = await executorGuardsAndReconciliationJourney();
  expect(result.staleLeaseCode).toBe("REVISION_CONFLICT");
  expect(result.expiredLeaseCode).toBe("REVISION_CONFLICT");
  expect(result.budgetCode).toBe("REVISION_CONFLICT");
  expect(result.aliveUncertainCount).toBe(0);
  expect(result.aliveRequeuedCount).toBe(0);
  expect(result.shutdownStatus).toBe("offline");
  expect(result.shutdownUncertainCount).toBe(2);
  expect(result.shutdownReplayMatches).toBe(true);
  expect(result.claudeRequeuedBudgetJob).toBe(true);
  expect(result.codexReconnectStatus).toBe("online");
  expect(result.codexAvailableIncludesPinned).toBe(true);
  expect(result.wrongRevCode).toBe("REVISION_CONFLICT");
  expect(result.wrongStateCompleteCode).toBe("REVISION_CONFLICT");
  expect(result.missingExecutorCode).toBe("NOT_FOUND");
  expect(result.missingJobCode).toBe("NOT_FOUND");
  expect(result.digestMismatchCode).toBe("REVISION_CONFLICT");
  expect(result.reassignedToCodex).toBe(true);
  expect(result.staleOldHolderCode).toBe("REVISION_CONFLICT");
}, 30000);
