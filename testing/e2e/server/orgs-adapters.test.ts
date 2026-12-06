import { expect, test } from "bun:test";
import {
  organizationsOnboardingBillingLifecycleJourney,
  providerAdaptersFullJourney,
} from "../../factories/orgs-adapters.ts";

test("enforces product catalog graphs, onboarding seats and last-owner protection, budget-isolated billing, and tombstone-safe recovery", async () => {
  const result = await organizationsOnboardingBillingLifecycleJourney();
  expect(result.unknownDepCode).toBe("REVISION_CONFLICT");
  expect(result.cycleCode).toBe("REVISION_CONFLICT");
  expect(result.unknownPlanSvcCode).toBe("REVISION_CONFLICT");
  expect(result.privateExposureCode).toBe("REVISION_CONFLICT");
  expect(result.catalogReplayMatches).toBe(true);
  expect(result.lastOwnerCode).toBe("REVISION_CONFLICT");
  expect(result.purgeUnderHoldCode).toBe("REVISION_CONFLICT");
  expect(result.companyReplayMatches).toBe(true);
  expect(result.invitedReplayMatches).toBe(true);
  expect(result.seatFullCode).toBe("REVISION_CONFLICT");
  expect(result.missingMemberCode).toBe("NOT_FOUND");
  expect(result.delegatedRole).toBe("delegate");
  expect(result.switchedWorkspaceMatches).toBe(true);
  expect(result.transferredNewOwner).toBe(true);
  expect(result.removedOldOwnerCount).toBe(2);
  expect(result.billedReplayMatches).toBe(true);
  expect(result.duplicateProviderEventNoDoubleCharge).toBe(true);
  expect(result.budgetExceededCode).toBe("REVISION_CONFLICT");
  expect(result.retainedCopyCount).toBe(1);
  expect(result.blockedPurgedResurrection).toBe(true);
  expect(result.restoredFreshIncluded).toBe(true);
  expect(result.restoredReplayMatches).toBe(true);
  expect(result.archivedFlag).toBe(true);
  expect(result.catalogPresent).toBe(true);
  expect(result.staleMemberCode).toBe("REVISION_CONFLICT");
  expect(result.staleBillingCode).toBe("REVISION_CONFLICT");
  expect(result.staleLifecycleCode).toBe("REVISION_CONFLICT");
  expect(result.missingOrgCode).toBe("NOT_FOUND");
  expect(result.digestMismatchCode).toBe("REVISION_CONFLICT");
}, 30000);

test("verifies GitHub, GitLab, Jira, and Slack adapters with HMAC signatures, instance isolation, token expiry, scopes, conflicts, and rate limits", async () => {
  const result = await providerAdaptersFullJourney();
  expect(result.githubReplayMatches).toBe(true);
  expect(result.ghBadSigCode).toBe("ACCESS_DENIED");
  expect(result.ghBadSigLenMatchCode).toBe("ACCESS_DENIED");
  expect(result.ghEventDuplicate).toBe(false);
  expect(result.ghEventReplayMatches).toBe(true);
  expect(result.ghDuplicateFlag).toBe(true);
  expect(result.ghWriteBackStatus).toBe(200);
  expect(result.ghWriteBackReplayMatches).toBe(true);
  expect(result.revokedUpdatedFlag).toBe(true);
  expect(result.revokedReplayMatches).toBe(true);
  expect(result.revokedDispatchCode).toBe("ACCESS_DENIED");
  expect(result.revokedIngestCode).toBe("ACCESS_DENIED");
  expect(result.glWrongInstanceCode).toBe("ACCESS_DENIED");
  expect(result.glDeniedScopeCode).toBe("ACCESS_DENIED");
  expect(result.glRotatedRev).toBe(2);
  expect(result.glMrWriteStatus).toBe(200);
  expect(result.jiraExpiredCode).toBe("ACCESS_DENIED");
  expect(result.jiraForbiddenTransitionCode).toBe("REVISION_CONFLICT");
  expect(result.jiraRemoteDeniedCode).toBe("ACCESS_DENIED");
  expect(result.slackUnmappedCode).toBe("ACCESS_DENIED");
  expect(result.slackMappedMemberMatches).toBe(true);
  expect(result.slackRateLimitCode).toBe("REQUEST_LIMIT");
  expect(result.slackReplyStatus).toBe(200);
  expect(result.staleRotateCode).toBe("REVISION_CONFLICT");
  expect(result.missingConnCode).toBe("NOT_FOUND");
  expect(result.digestConflictCode).toBe("REVISION_CONFLICT");
  expect(result.listedConnections).toBe(5);
  expect(result.listedEvents).toBe(2);
  expect(result.mockRequestCount).toBeGreaterThanOrEqual(6);
}, 30000);
