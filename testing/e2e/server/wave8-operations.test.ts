import { expect, test } from "bun:test";
import {
  wave8FederationStorageAndAutomationBackupJourney,
  wave8WorkflowSchedulingAndOwnershipJourney,
} from "../../factories/wave8-operations.ts";

test("runs parallel workflow branches with join ordering, rejects broken bindings and forged lease tokens, and records run knowledge", async () => {
  const result = await wave8WorkflowSchedulingAndOwnershipJourney();
  expect(result.brokenBindingCode).toBe("INVALID_DEPENDENCIES");
  expect(result.joinBlockedCode).toBe("REVISION_CONFLICT");
  expect(result.wrongTokenCode).toBe("REVISION_CONFLICT");
  expect(result.finalState).toBe("awaiting-review");
  expect(result.allThreeStepsDone).toBe(true);
  expect(result.runKbRecorded).toBe(true);
}, 30000);

test("proves extension conformance selection, cross-installation traced federation parity, artifact dashboard access, and automation backup preservation", async () => {
  const result = await wave8FederationStorageAndAutomationBackupJourney();
  expect(result.extNamespace).toBe("conformance_ext");
  expect(result.scopedSelectorDistinguishesCore).toBe(true);
  expect(result.fedApiStatus).toBe(200);
  expect(result.fedMcpSeesNode).toBe(true);
  expect(result.fedTracePropagated).toBe(true);
  expect(result.restoredCopyStartsDisabled).toBe(true);
  expect(result.failedUpgradeBlocked).toBe(true);
  expect(result.autoPreservedAfterFailedUpgrade).toBe(true);
  expect(result.artifactsDashboardStatus).toBe(200);
}, 30000);
