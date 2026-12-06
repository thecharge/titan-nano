import { GitHubAdapter } from "@titan/adapter-github";
import { GitLabAdapter } from "@titan/adapter-gitlab";
import { JiraAdapter } from "@titan/adapter-jira";
import { SlackAdapter } from "@titan/adapter-slack";
import {
  AdapterDeliveryMode,
  AdapterKitSettings,
  AdapterProviders,
  ExtensionProvider,
} from "@titan/constants";
import {
  assertIsolatedLocalEndpoint,
  createDeclarativeExtensionManifest,
  createIsolatedAdapterManifest,
  runExtensionConformance,
} from "@titan/extension-kit";
import { TitanClient } from "@titan/sdk";
import { serverFixture } from "./server.ts";

function startProviderMockServer() {
  const calls: string[] = [];
  let mode = "ok";
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const provider = request.headers.get("x-titan-adapter-provider") ?? "unknown";
      const action = request.headers.get("x-titan-adapter-action") ?? "unknown";
      const body = await request.text();
      calls.push(`${provider}:${action}:${body}`);
      if (mode === "rate-limit") return new Response("rate limited", { status: 429 });
      if (mode === "conflict") return new Response("transition conflict", { status: 409 });
      if (mode === "forbidden") return new Response("forbidden transition", { status: 403 });
      return Response.json({ accepted: true, provider, action });
    },
  });
  return {
    server,
    calls,
    url: `http://127.0.0.1:${server.port}`,
    setMode(next: string) {
      mode = next;
    },
  };
}

async function expectError(work: () => Promise<unknown>): Promise<string> {
  try {
    await work();
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export async function runGitHubAndGitLabAdaptersE2E() {
  const mock = startProviderMockServer();
  const fixture = await serverFixture();
  try {
    const client = new TitanClient({ origin: fixture.server.url.origin });
    const future = Date.now() + 3_600_000;
    const gh = new GitHubAdapter(client, {
      name: "Local GitHub App",
      instanceUrl: mock.url,
      declaredVersion: AdapterKitSettings.githubVersion,
      deliveryMode: AdapterDeliveryMode.webhook,
      webhookSecret: "gh-secret-01234567",
      accessToken: "ghs_local_token",
      tokenExpiresAt: future,
      scopes: [AdapterKitSettings.githubReadScope, AdapterKitSettings.githubWriteScope],
      actorMap: {},
      allowExternalHost: false,
    });
    const ghConn = await gh.register("gh-reg-1");
    const ghPayload = {
      deliveryId: "gh-del-1",
      repository: "thecharge/titan-nano",
      issueNumber: 42,
      title: "Verify GitHub adapter package",
      body: "Ensure HMAC signature and authorized write-back work.",
      externalActor: "github-reviewer",
    };
    const ghSig = gh.signWebhook(ghPayload);
    const ghFirst = await gh.ingestIssueWebhook(ghConn.id, "gh-ev-1", ghPayload, ghSig);
    const ghDup = await gh.ingestIssueWebhook(ghConn.id, "gh-ev-2", ghPayload, ghSig);
    const ghBadSig = await expectError(() =>
      gh.ingestIssueWebhook(ghConn.id, "gh-ev-bad", ghPayload, "00".repeat(32)),
    );
    const ghDrift = await expectError(() =>
      gh.ingestIssueWebhook(ghConn.id, "gh-ev-drift", { broken: true }, ghSig),
    );
    const ghComment = await gh.postReviewComment(ghConn.id, "gh-comment-1", 42, "Verified locally");
    await gh.rotateOrRevoke(ghConn.id, ghConn.revision, "gh-revoke-1", true);
    const ghAfterRevoke = await expectError(() =>
      gh.postReviewComment(ghConn.id, "gh-comment-2", 42, "Should fail"),
    );

    const gl = new GitLabAdapter(client, {
      name: "Self-Managed GitLab",
      instanceUrl: mock.url,
      declaredVersion: AdapterKitSettings.gitlabVersion,
      deliveryMode: AdapterDeliveryMode.webhook,
      webhookSecret: "gl-secret-01234567",
      accessToken: "gitlab_local_token",
      tokenExpiresAt: future,
      scopes: [AdapterKitSettings.gitlabReadScope, AdapterKitSettings.gitlabWriteScope],
      actorMap: {},
      allowExternalHost: false,
    });
    const glConn = await gl.register("gl-reg-1");
    const glPayload = {
      deliveryId: "gl-del-1",
      projectPath: "titan/core",
      mergeRequestIid: 19,
      title: "Add GitLab adapter package",
      description: "Check version declaration and instance isolation.",
      externalActor: "gitlab-dev",
      instanceUrl: mock.url,
    };
    const glSig = gl.signWebhook(glPayload);
    const glEvent = await gl.ingestMergeRequestWebhook(glConn.id, "gl-ev-1", glPayload, glSig);
    const glMismatch = await expectError(() =>
      gl.ingestMergeRequestWebhook(
        glConn.id,
        "gl-ev-foreign",
        { ...glPayload, deliveryId: "gl-del-2", instanceUrl: "http://127.0.0.1:9999" },
        gl.signWebhook({
          ...glPayload,
          deliveryId: "gl-del-2",
          instanceUrl: "http://127.0.0.1:9999",
        }),
      ),
    );
    const glDrift = await expectError(() =>
      gl.ingestMergeRequestWebhook(glConn.id, "gl-ev-drift", { invalid: 1 }, glSig),
    );
    const glRotated = await gl.rotateToken(
      glConn.id,
      glConn.revision,
      "gl-rot-1",
      "gitlab_rotated_token",
      future + 3_600_000,
    );
    const glNote = await gl.postMergeRequestNote(glConn.id, "gl-note-1", 19, "Reviewed MR");
    return {
      ghFirstDuplicate: ghFirst.duplicate,
      ghSecondDuplicate: ghDup.duplicate,
      ghBadSigRejected: ghBadSig.length > 0,
      ghDriftRejected: ghDrift.includes("drifted"),
      ghCommentDelivered: ghComment.httpStatus === 200,
      ghAfterRevokeRejected: ghAfterRevoke.length > 0,
      glEventThread: glEvent.threadKey,
      glMismatchRejected: glMismatch.length > 0,
      glDriftRejected: glDrift.includes("drifted"),
      glRotatedRevision: glRotated.revision,
      glNoteDelivered: glNote.httpStatus === 200,
      mockCallsCount: mock.calls.length,
    };
  } finally {
    mock.server.stop(true);
    await fixture.close();
  }
}

export async function runJiraSlackAndExtensionKitE2E() {
  const mock = startProviderMockServer();
  const fixture = await serverFixture();
  try {
    const client = new TitanClient({ origin: fixture.server.url.origin });
    const future = Date.now() + 3_600_000;
    const jira = new JiraAdapter(client, {
      name: "Jira Cloud Mock",
      instanceUrl: mock.url,
      declaredVersion: AdapterKitSettings.jiraVersion,
      deliveryMode: AdapterDeliveryMode.webhook,
      webhookSecret: "jira-secret-012345",
      accessToken: "jira_oauth_1",
      tokenExpiresAt: future,
      scopes: [AdapterKitSettings.jiraReadScope, AdapterKitSettings.jiraWriteScope],
      actorMap: {},
      allowExternalHost: false,
    });
    const jiraConn = await jira.register("jira-reg-1");
    const jiraPayload = {
      deliveryId: "jira-del-1",
      issueKey: "TITAN-101",
      summary: "Deliver Jira Cloud OAuth adapter",
      priority: "High",
      transition: "In Review",
      externalActor: "jira-owner",
    };
    const jiraSig = jira.signWebhook(jiraPayload);
    const jiraEvent = await jira.ingestIssueEvent(jiraConn.id, "jira-ev-1", jiraPayload, jiraSig);
    const jiraDrift = await expectError(() =>
      jira.ingestIssueEvent(jiraConn.id, "jira-ev-drift", { bad: true }, jiraSig),
    );
    const jiraRenewed = await jira.renewOAuthToken(
      jiraConn.id,
      jiraConn.revision,
      "jira-renew-1",
      "jira_oauth_2",
      future + 3_600_000,
    );
    const jiraOk = await jira.transitionIssue(
      jiraConn.id,
      "jira-tr-1",
      "TITAN-101",
      "Done",
      "Verified",
    );
    mock.setMode("conflict");
    const jiraConflict = await expectError(() =>
      jira.transitionIssue(jiraConn.id, "jira-tr-2", "TITAN-101", "Closed", "Conflict test"),
    );
    mock.setMode("forbidden");
    const jiraForbidden = await expectError(() =>
      jira.transitionIssue(jiraConn.id, "jira-tr-3", "TITAN-101", "Deleted", "Forbidden test"),
    );
    mock.setMode("ok");

    const slack = new SlackAdapter(client, {
      name: "Local Slack Socket Mode",
      instanceUrl: mock.url,
      declaredVersion: AdapterKitSettings.slackVersion,
      deliveryMode: AdapterDeliveryMode.socketMode,
      webhookSecret: "slack-secret-01234",
      accessToken: "slack_local_token",
      tokenExpiresAt: future,
      scopes: [AdapterKitSettings.slackReadScope, AdapterKitSettings.slackWriteScope],
      actorMap: { "U-ALICE": fixture.identity.identityId },
      allowExternalHost: false,
    });
    const slackConn = await slack.register("slack-reg-1");
    const slackPayload = {
      deliveryId: "slack-del-1",
      channel: "C-DELIVERY",
      threadTs: "1730000001.000100",
      text: "Status update for v2 delivery",
      externalActor: "U-ALICE",
    };
    const slackSig = slack.signCallback(slackPayload);
    const slackEvent = await slack.ingestThreadCallback(
      slackConn.id,
      "slack-ev-1",
      slackPayload,
      slackSig,
      true,
    );
    const slackUnmapped = await expectError(() =>
      slack.ingestThreadCallback(
        slackConn.id,
        "slack-ev-unmapped",
        { ...slackPayload, deliveryId: "slack-del-2", externalActor: "U-UNKNOWN" },
        slack.signCallback({
          ...slackPayload,
          deliveryId: "slack-del-2",
          externalActor: "U-UNKNOWN",
        }),
        true,
      ),
    );
    const slackDrift = await expectError(() =>
      slack.ingestThreadCallback(slackConn.id, "slack-ev-drift", { bad: 1 }, slackSig, false),
    );
    const slackReply = await slack.replyToThread(
      slackConn.id,
      "slack-reply-1",
      "C-DELIVERY",
      "1730000001.000100",
      "All gates passed.",
    );
    mock.setMode("rate-limit");
    const slackRateLimited = await expectError(() =>
      slack.replyToThread(
        slackConn.id,
        "slack-reply-2",
        "C-DELIVERY",
        "1730000001.000100",
        "Retry later.",
      ),
    );
    mock.setMode("ok");

    const declarative = createDeclarativeExtensionManifest("custom_review_helper");
    const isolated = createIsolatedAdapterManifest(
      ExtensionProvider.github,
      "isolated_github_ext",
      mock.url,
    );
    const conformance = await runExtensionConformance(client, declarative);
    const isolatedConformance = await runExtensionConformance(client, isolated);
    const externalHostBlocked = await expectError(async () =>
      assertIsolatedLocalEndpoint("https://api.github.com"),
    );
    const badProtocolBlocked = await expectError(async () =>
      assertIsolatedLocalEndpoint("ftp://127.0.0.1/file"),
    );
    return {
      jiraThread: jiraEvent.threadKey,
      jiraDriftRejected: jiraDrift.includes("drifted"),
      jiraRenewedRevision: jiraRenewed.revision,
      jiraOkDelivered: jiraOk.httpStatus === 200,
      jiraConflictStatus: jiraConflict.length > 0 ? 409 : 0,
      jiraForbiddenStatus: jiraForbidden.length > 0 ? 403 : 0,
      slackMappedActor: slackEvent.mappedMemberId === fixture.identity.identityId,
      slackUnmappedRejected: slackUnmapped.length > 0,
      slackDriftRejected: slackDrift.includes("drifted"),
      slackReplyDelivered: slackReply.httpStatus === 200,
      slackRateLimitStatus: slackRateLimited.length > 0 ? 429 : 0,
      conformancePassed: conformance.passed && conformance.removedState === "removed",
      isolatedConformancePassed:
        isolatedConformance.passed && isolatedConformance.removedState === "removed",
      externalHostBlocked: externalHostBlocked.includes("non-loopback"),
      badProtocolBlocked: badProtocolBlocked.includes("non-loopback"),
    };
  } finally {
    mock.server.stop(true);
    await fixture.close();
  }
}

export async function runDashboardBlueprintsE2E() {
  const fixture = await serverFixture();
  try {
    const base = fixture.server.url;
    const adaptersHtml = await (await fetch(new URL("/dashboard?view=adapters", base))).text();
    const statuses: number[] = [];
    for (const provider of AdapterProviders) {
      const response = await fetch(
        new URL(`/dashboard/${AdapterKitSettings.blueprintAction}`, base),
        {
          method: "POST",
          headers: {
            origin: base.origin,
            "content-type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            requestKey: `bp-${provider}`,
            provider,
            endpoint: "http://127.0.0.1:9199",
          }).toString(),
          redirect: "manual",
        },
      );
      statuses.push(response.status);
    }
    const invalidBlueprint = await fetch(
      new URL(`/dashboard/${AdapterKitSettings.blueprintAction}`, base),
      {
        method: "POST",
        headers: {
          origin: base.origin,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          requestKey: "bp-unknown",
          provider: "unknown-provider",
          endpoint: "http://127.0.0.1:9199",
        }).toString(),
        redirect: "manual",
      },
    );
    return {
      hasOutOfBoxBlueprints:
        adaptersHtml.includes("GitHub App Component") &&
        adaptersHtml.includes("GitLab Component") &&
        adaptersHtml.includes("Jira Cloud Component") &&
        adaptersHtml.includes("Slack Component"),
      statuses,
      invalidStatus: invalidBlueprint.status,
    };
  } finally {
    await fixture.close();
  }
}
