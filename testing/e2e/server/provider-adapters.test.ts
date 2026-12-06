import { expect, test } from "bun:test";
import { stageGuide } from "../../factories/documentation.ts";
import {
  runDashboardBlueprintsE2E,
  runGitHubAndGitLabAdaptersE2E,
  runJiraSlackAndExtensionKitE2E,
} from "../../factories/provider-adapters-e2e.ts";

test("verifies @titan/adapter-github and @titan/adapter-gitlab against isolated local mock servers", async () => {
  const result = await runGitHubAndGitLabAdaptersE2E();
  expect(result.ghFirstDuplicate).toBe(false);
  expect(result.ghSecondDuplicate).toBe(true);
  expect(result.ghBadSigRejected).toBe(true);
  expect(result.ghDriftRejected).toBe(true);
  expect(result.ghCommentDelivered).toBe(true);
  expect(result.ghAfterRevokeRejected).toBe(true);
  expect(result.glEventThread).toBe("gitlab/mr/titan/core/19");
  expect(result.glMismatchRejected).toBe(true);
  expect(result.glDriftRejected).toBe(true);
  expect(result.glRotatedRevision).toBe(2);
  expect(result.glNoteDelivered).toBe(true);
  expect(result.mockCallsCount).toBe(2);
}, 25000);

test("verifies @titan/adapter-jira, @titan/adapter-slack, and @titan/extension-kit conformance", async () => {
  const result = await runJiraSlackAndExtensionKitE2E();
  expect(result.jiraThread).toBe("jira/issue/TITAN-101");
  expect(result.jiraDriftRejected).toBe(true);
  expect(result.jiraRenewedRevision).toBe(2);
  expect(result.jiraOkDelivered).toBe(true);
  expect(result.jiraConflictStatus).toBe(409);
  expect(result.jiraForbiddenStatus).toBe(403);
  expect(result.slackMappedActor).toBe(true);
  expect(result.slackUnmappedRejected).toBe(true);
  expect(result.slackDriftRejected).toBe(true);
  expect(result.slackReplyDelivered).toBe(true);
  expect(result.slackRateLimitStatus).toBe(429);
  expect(result.conformancePassed).toBe(true);
  expect(result.isolatedConformancePassed).toBe(true);
  expect(result.externalHostBlocked).toBe(true);
  expect(result.badProtocolBlocked).toBe(true);
}, 25000);

test("provisions out-of-the-box GitHub, GitLab, Jira, and Slack adaptable component blueprints from the dashboard", async () => {
  const result = await runDashboardBlueprintsE2E();
  expect(result.hasOutOfBoxBlueprints).toBe(true);
  expect(result.statuses).toEqual([303, 303, 303, 303]);
  expect(result.invalidStatus).toBe(400);
  await stageGuide("provider-adapters", [
    "Verified @titan/adapter-github, @titan/adapter-gitlab, @titan/adapter-jira, @titan/adapter-slack, and @titan/extension-kit against isolated local mock servers.",
    "Verified one-click dashboard provisioning of adaptable GitHub, GitLab, Jira, and Slack components without core provider coupling.",
  ]);
}, 25000);
