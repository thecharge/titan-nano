import { expect, test } from "bun:test";
import {
  multiDisciplineAlignmentAndCalibrationJourney,
  threeHarnessesTwoUsersJourney,
  threeTitansFederationAndDisconnectJourney,
} from "../../factories/multiplayer-alignment.ts";

test("aligns multi-discipline teams with calibrated evaluators and invalidates approvals when scope or evaluator policy changes", async () => {
  const result = await multiDisciplineAlignmentAndCalibrationJourney();
  expect(result.gateMode).toBe("advisory");
  expect(result.passedPolicy).toBe(true);
  expect(result.dispatchedState).toBe("running");
  expect(result.approvalsStaleAfterRedirect).toBe(true);
  expect(result.ackedRevisionAdvanced).toBe(true);
  expect(result.recalibrationRequiredAfterEvalChange).toBe(true);
}, 30000);

test("runs three harnesses for two users on one Titan with private knowledge isolation, helper turns, independent falsification, and dashboard views", async () => {
  const result = await threeHarnessesTwoUsersJourney();
  expect(result.peerPrivateCode).toBe("NOT_FOUND");
  expect(result.outsiderPrivateCode).toBe("NOT_FOUND");
  expect(result.harnessCount).toBe(3);
  expect(result.peerReplyOrdered).toBe(true);
  expect(result.boardEntriesCount).toBe(2);
  expect(result.executorCompletedValid).toBe(true);
  expect(result.runFinalState).toBe("accepted");
  expect(result.dashboardShowsMultiplayer).toBe(true);
}, 30000);

test("coordinates three federated Titans with a hosted coordinator, blocks disconnected stale writes, and fences expired authority", async () => {
  const result = await threeTitansFederationAndDisconnectJourney();
  expect(result.nodeCount).toBe(3);
  expect(result.westDegraded).toBe(true);
  expect(result.noQuorumCode).toBe("ACCESS_DENIED");
  expect(result.staleAuthorityCode).toBe("REVISION_CONFLICT");
  expect(result.retractedFlag).toBe(true);
}, 30000);
