import { expect, test } from "bun:test";
import {
  portableExportSkillGuideAndKnowledgeScopeJourney,
  verificationAuthoringLifecycleJourney,
} from "../../factories/verification-lifecycle.ts";

test("plans dry-runs without execution, enforces scoped verification and proof-bound publication, and invalidates proofs on persona edits", async () => {
  const result = await verificationAuthoringLifecycleJourney();
  expect(result.workflowPlan.dispatched).toBe(false);
  expect(result.workflowPlan.executed).toBe(false);
  expect(result.workflowPlan.reservedBudget).toBe(0);
  expect(result.workflowPlan.filesChanged).toEqual([]);
  expect(result.workflowPlan.dependencies.length).toBe(2);
  expect(result.workflowPlan.requiredPermissions).toEqual(["catalog:read", "runs:start"]);
  expect(result.skillPlan.requiredPermissions).toEqual(["catalog:read"]);
  expect(result.unsafePathCode).toBe("INVALID_INPUT");
  expect(result.arbitraryCommandCode).toBe("INVALID_INPUT");
  expect(result.unresolvedStatus).toBe("unresolved");
  expect(result.blockedUnresolvedCode).toBe("REVISION_CONFLICT");
  expect(result.replayedReportIdMatch).toBe(true);
  expect(result.replayConflictCode).toBe("REVISION_CONFLICT");
  expect(result.replayedPublicationIdMatch).toBe(true);
  expect(result.publishedPersonaRevision).toBe(1);
  expect(result.staleRevisionPublishCode).toBe("REVISION_CONFLICT");
  expect(result.invalidatedPersonaCode).toBe("REVISION_CONFLICT");
  expect(result.missingItemCode).toBe("NOT_FOUND");
}, 30000);

test("exports bounded secret-free bundles, generates registry skill guidance with stale-contract checks, and preserves user/project KB scopes", async () => {
  const result = await portableExportSkillGuideAndKnowledgeScopeJourney();
  expect(result.fullExportEntries).toBe(2);
  expect(result.componentRedactedCount).toBeGreaterThanOrEqual(1);
  expect(result.componentSecretsExcluded).toBe(true);
  expect(result.componentExportHasNoRawSecret).toBe(true);
  expect(result.tinyLimitCode).toBe("INVALID_INPUT");
  expect(result.retiredDryRunCode).toBe("INVALID_DEPENDENCIES");
  expect(result.retiredHistoryPreserved).toBe(true);
  expect(result.allGuideCount).toBeGreaterThanOrEqual(200);
  expect(result.domainGuideCount).toBe(5);
  expect(result.domainGuideAuthoritative).toBe(true);
  expect(result.verifiedDigestMatched).toBe(true);
  expect(result.staleContractCode).toBe("REVISION_CONFLICT");
  expect(result.combinedHasUserAndProject).toBe(true);
  expect(result.steeringRetainsCitation).toBe(true);
  expect(result.quarantinedNotAccepted).toBe(true);
  expect(result.foreignProjectEmpty).toBe(true);
}, 30000);
