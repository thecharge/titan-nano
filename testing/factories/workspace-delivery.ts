import { CatalogError } from "@titan/catalog";
import { CampaignOperations, SpaceOperations, SpecOperations } from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { serveLocal } from "@titan/server";
import { mapCapped } from "@titan/streams";
import {
  BoardResultSchema,
  CampaignResultSchema,
  ChannelViewResultSchema,
  SpecResultSchema,
} from "@titan/types";
import { FixtureDatabase } from "./catalog.ts";
import { closeFixtureResources } from "./fixture-cleanup.ts";
import { mcpClient, serverFixture } from "./server.ts";

async function deliveryFixture() {
  const fixture = await serverFixture();
  const peer = { ...fixture.identity, identityId: crypto.randomUUID() };
  const outsider = { ...fixture.identity, identityId: crypto.randomUUID() };
  await fixture.database.unsafe(FixtureDatabase.membership, [
    peer.workspaceId,
    peer.identityId,
    "editor",
  ]);
  await fixture.database.unsafe(FixtureDatabase.membership, [
    outsider.workspaceId,
    outsider.identityId,
    "editor",
  ]);
  const client = await mcpClient(fixture.server.url);
  const sdk = new TitanClient({ origin: fixture.server.url.origin });
  const peerServer = serveLocal(fixture.catalog, peer, fixture.telemetry);
  const peerSdk = new TitanClient({ origin: peerServer.url.origin });
  const outsiderServer = serveLocal(fixture.catalog, outsider, fixture.telemetry);
  const outsiderSdk = new TitanClient({ origin: outsiderServer.url.origin });
  return {
    ...fixture,
    peer,
    outsider,
    client,
    sdk,
    peerServer,
    peerSdk,
    outsiderServer,
    outsiderSdk,
  };
}

export async function usingDelivery<T>(
  work: (fixture: Awaited<ReturnType<typeof deliveryFixture>>) => Promise<T>,
): Promise<T> {
  const fixture = await deliveryFixture();
  try {
    return await work(fixture);
  } finally {
    await closeFixtureResources([
      () => fixture.outsiderServer.stop(true),
      () => fixture.peerServer.stop(true),
      () => fixture.client.close(),
      () => fixture.close(),
    ]);
  }
}

export async function codeOf(action: Promise<unknown>): Promise<string | null> {
  return action.then(
    () => null,
    (error: unknown) => {
      if (error instanceof CatalogError) return error.code;
      if (error instanceof Error && "code" in error) return String(error.code);
      return "UNKNOWN";
    },
  );
}

export async function campaignLifecycleJourney(mode: string) {
  return usingDelivery(async (fixture) => {
    const createKey = crypto.randomUUID();
    const createdReply = await fixture.client.callTool({
      name: "campaigns_create",
      arguments: {
        requestKey: createKey,
        title: `Campaign ${mode}`,
        goal: "Ship checked v2 delivery",
        repository: "titan-nano",
        acceptanceRules: ["Independent challenge required"],
        participants: [fixture.peer.identityId],
        budgetLimit: 100,
      },
    });
    let campaign = CampaignResultSchema.parse(createdReply.structuredContent).result;
    const replayed = (
      await fixture.sdk.call(CampaignOperations.create, {
        requestKey: createKey,
        title: `Campaign ${mode}`,
        goal: "Ship checked v2 delivery",
        repository: "titan-nano",
        acceptanceRules: ["Independent challenge required"],
        participants: [fixture.peer.identityId],
        budgetLimit: 100,
      })
    ).result;
    const draftReserve = await codeOf(
      fixture.sdk.call(CampaignOperations.reserve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "reserve",
        amount: 20,
      }),
    );
    campaign = (
      await fixture.sdk.call(CampaignOperations.approve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
      })
    ).result;
    const competing = await mapCapped([60, 60], 2, (amount) =>
      codeOf(
        fixture.sdk.call(CampaignOperations.reserve, {
          id: campaign.id,
          expectedRevision: campaign.revision,
          requestKey: crypto.randomUUID(),
          action: "reserve",
          amount,
        }),
      ),
    );
    campaign = (await fixture.sdk.call(CampaignOperations.read, { id: campaign.id })).result;
    const overBudget = await codeOf(
      fixture.sdk.call(CampaignOperations.reserve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "reserve",
        amount: 50,
      }),
    );
    const reservationId = campaign.reservations[0]?.id ?? crypto.randomUUID();
    campaign = (
      await fixture.sdk.call(CampaignOperations.reserve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: mode === "settle" ? "settle" : "release",
        reservationId,
      })
    ).result;
    campaign = (
      await fixture.sdk.call(CampaignOperations.reserve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "reserve",
        amount: 10,
      })
    ).result;
    campaign = (
      await fixture.sdk.call(CampaignOperations.control, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "pause",
      })
    ).result;
    const pausedReserve = await codeOf(
      fixture.sdk.call(CampaignOperations.reserve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "reserve",
        amount: 5,
      }),
    );
    campaign = (
      await fixture.sdk.call(CampaignOperations.control, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "resume",
      })
    ).result;
    const reconciledReserved = campaign.budgetReserved;
    campaign = (
      await fixture.sdk.call(CampaignOperations.update, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        goal: "Ship checked v2 delivery with stricter rules",
        acceptanceRules: ["Independent challenge required", "Zero failing checks"],
        budgetLimit: 100,
      })
    ).result;
    const resetToDraft = campaign.state === "draft" && campaign.approvals.length === 0;
    campaign = (
      await fixture.sdk.call(CampaignOperations.approve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
      })
    ).result;
    const digest = "a".repeat(64);
    const failedCheckBlocked = await codeOf(
      fixture.sdk.call(CampaignOperations.decide, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: digest,
        authorId: fixture.identity.identityId,
        challengerId: fixture.peer.identityId,
        checks: [
          { name: "unit", passed: true, evidence: "ok" },
          { name: "falsify", passed: false, evidence: "failed" },
        ],
        reason: "Try bypassing failed check",
      }),
    );
    const selfReviewBlocked = await codeOf(
      fixture.sdk.call(CampaignOperations.decide, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: digest,
        authorId: fixture.identity.identityId,
        challengerId: fixture.identity.identityId,
        checks: [{ name: "unit", passed: true, evidence: "ok" }],
        reason: "Try self review",
      }),
    );
    const peerDecideDenied = await codeOf(
      fixture.peerSdk.call(CampaignOperations.decide, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: digest,
        authorId: fixture.identity.identityId,
        challengerId: fixture.peer.identityId,
        checks: [{ name: "unit", passed: true, evidence: "ok" }],
        reason: "Non-owner decision",
      }),
    );
    campaign = (
      await fixture.sdk.call(CampaignOperations.decide, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: digest,
        authorId: fixture.identity.identityId,
        challengerId: fixture.peer.identityId,
        checks: [{ name: "falsify", passed: true, evidence: "verified independently" }],
        reason: "All checks passed with independent challenger",
      })
    ).result;
    const listed = (await fixture.sdk.call(CampaignOperations.list, {})).result;
    const outsiderHidden = await codeOf(
      fixture.outsiderSdk.call(CampaignOperations.read, { id: campaign.id }),
    );
    return {
      replayedSame: replayed.id === campaign.id,
      draftReserve,
      competingWinners: competing.filter((entry) => entry === null).length,
      overBudget,
      pausedReserve,
      reconciledReserved,
      resetToDraft,
      failedCheckBlocked,
      selfReviewBlocked,
      peerDecideDenied,
      finalState: campaign.state,
      publicationState: campaign.decision?.publicationState ?? null,
      listedCount: listed.length,
      outsiderHidden,
    };
  });
}

export async function campaignStopAndErrors(mode: string) {
  return usingDelivery(async (fixture) => {
    let campaign = (
      await fixture.sdk.call(CampaignOperations.create, {
        requestKey: crypto.randomUUID(),
        title: `Stop test ${mode}`,
        goal: "Test stop and conflicts",
        repository: "titan-nano",
        acceptanceRules: ["Rule"],
        participants: [fixture.peer.identityId],
        budgetLimit: 50,
      })
    ).result;
    campaign = (
      await fixture.sdk.call(CampaignOperations.approve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
      })
    ).result;
    const activeResumeConflict = await codeOf(
      fixture.sdk.call(CampaignOperations.control, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "resume",
      }),
    );
    const badReserve = await codeOf(
      fixture.sdk.call(CampaignOperations.reserve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "settle",
        reservationId: crypto.randomUUID(),
      }),
    );
    campaign = (
      await fixture.sdk.call(CampaignOperations.reserve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "reserve",
        amount: 30,
      })
    ).result;
    const shrinkBudgetConflict = await codeOf(
      fixture.sdk.call(CampaignOperations.update, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        goal: "Shrink",
        acceptanceRules: ["Rule"],
        budgetLimit: 10,
      }),
    );
    const stopKey = crypto.randomUUID();
    campaign = (
      await fixture.sdk.call(CampaignOperations.control, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: stopKey,
        action: "stop",
      })
    ).result;
    const stopReplay = (
      await fixture.sdk.call(CampaignOperations.control, {
        id: campaign.id,
        expectedRevision: campaign.revision - 1,
        requestKey: stopKey,
        action: "stop",
      })
    ).result;
    const conflictReplay = await codeOf(
      fixture.sdk.call(CampaignOperations.control, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: stopKey,
        action: "pause",
      }),
    );
    const stoppedUpdate = await codeOf(
      fixture.sdk.call(CampaignOperations.update, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        goal: "After stop",
        acceptanceRules: ["Rule"],
        budgetLimit: 50,
      }),
    );
    const stoppedApprove = await codeOf(
      fixture.sdk.call(CampaignOperations.approve, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
      }),
    );
    const stoppedControl = await codeOf(
      fixture.sdk.call(CampaignOperations.control, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        action: "pause",
      }),
    );
    const stoppedDecide = await codeOf(
      fixture.sdk.call(CampaignOperations.decide, {
        id: campaign.id,
        expectedRevision: campaign.revision,
        requestKey: crypto.randomUUID(),
        candidateDigest: "b".repeat(64),
        authorId: fixture.identity.identityId,
        challengerId: fixture.peer.identityId,
        checks: [{ name: "c", passed: true, evidence: "ok" }],
        reason: "after stop",
      }),
    );
    return {
      activeResumeConflict,
      badReserve,
      shrinkBudgetConflict,
      stoppedState: campaign.state,
      replayedRevision: stopReplay.revision === campaign.revision,
      conflictReplay,
      stoppedUpdate,
      stoppedApprove,
      stoppedControl,
      stoppedDecide,
    };
  });
}

export async function nativeSpecDeliveryJourney(mode: string) {
  return usingDelivery(async (fixture) => {
    const specReply = await fixture.client.callTool({
      name: "specs_create",
      arguments: {
        requestKey: crypto.randomUUID(),
        title: `Native spec ${mode}`,
        summary: "Plan and deliver inside Titan without external tools.",
        acceptanceCriteria: ["All checks pass", "Independent challenge verified"],
      },
    });
    let spec = SpecResultSchema.parse(specReply.structuredContent).result;
    const unapprovedBacklog = await codeOf(
      fixture.sdk.call(SpecOperations.backlogCreate, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        title: "Premature work",
        rank: 10,
        rationale: "Before approval",
      }),
    );
    const unapprovedRelease = await codeOf(
      fixture.sdk.call(SpecOperations.releasePrepare, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        sourceDigest: "c".repeat(64),
        testPassed: true,
        proofPassed: true,
        documentsPassed: true,
        challengePassed: true,
      }),
    );
    spec = (
      await fixture.sdk.call(SpecOperations.transition, {
        id: spec.id,
        expectedRevision: spec.revision,
        requestKey: crypto.randomUUID(),
        action: "approve",
      })
    ).result;
    const competingEdits = await mapCapped(["Edit A", "Edit B"], 2, (summary) =>
      codeOf(
        fixture.sdk.call(SpecOperations.update, {
          id: spec.id,
          expectedRevision: spec.revision,
          requestKey: crypto.randomUUID(),
          title: spec.title,
          summary,
          acceptanceCriteria: spec.acceptanceCriteria,
        }),
      ),
    );
    spec = (await fixture.sdk.call(SpecOperations.read, { id: spec.id })).result;
    let firstTask = (
      await fixture.sdk.call(SpecOperations.backlogCreate, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        title: "Core implementation",
        rank: 20,
        rationale: "Foundation first",
      })
    ).result;
    let secondTask = (
      await fixture.sdk.call(SpecOperations.backlogCreate, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        title: "Dependent release step",
        rank: 5,
        rationale: "High priority but depends on core",
        dependencies: [firstTask.id],
        requiresGrant: true,
      })
    ).result;
    secondTask = (
      await fixture.sdk.call(SpecOperations.backlogDispatch, {
        id: secondTask.id,
        expectedRevision: secondTask.revision,
        requestKey: crypto.randomUUID(),
        grantPresent: false,
      })
    ).result;
    const blockedHighPriority = secondTask.state;
    firstTask = (
      await fixture.sdk.call(SpecOperations.backlogDispatch, {
        id: firstTask.id,
        expectedRevision: firstTask.revision,
        requestKey: crypto.randomUUID(),
      })
    ).result;
    secondTask = (
      await fixture.sdk.call(SpecOperations.backlogPrioritize, {
        id: secondTask.id,
        expectedRevision: secondTask.revision,
        requestKey: crypto.randomUUID(),
        rank: 1,
        reason: "Urgent customer request",
      })
    ).result;
    const runningPreserved =
      (await fixture.sdk.call(SpecOperations.backlogList, { specId: spec.id })).result.find(
        (item) => item.id === firstTask.id,
      )?.state ?? "";
    firstTask = (
      await fixture.sdk.call(SpecOperations.backlogDispatch, {
        id: firstTask.id,
        expectedRevision: firstTask.revision,
        requestKey: crypto.randomUUID(),
        complete: true,
      })
    ).result;
    secondTask = (
      await fixture.sdk.call(SpecOperations.backlogDispatch, {
        id: secondTask.id,
        expectedRevision: secondTask.revision,
        requestKey: crypto.randomUUID(),
        grantPresent: true,
      })
    ).result;
    const incompleteRelease = await codeOf(
      fixture.sdk.call(SpecOperations.releasePrepare, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        sourceDigest: "d".repeat(64),
        testPassed: true,
        proofPassed: false,
        documentsPassed: true,
        challengePassed: true,
      }),
    );
    const release = (
      await fixture.sdk.call(SpecOperations.releasePrepare, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        sourceDigest: "d".repeat(64),
        testPassed: true,
        proofPassed: true,
        documentsPassed: true,
        challengePassed: true,
      })
    ).result;
    const uncertainIncident = (
      await fixture.sdk.call(SpecOperations.incidentRecord, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        summary: "Restore disconnected before confirmation",
        outcomeConfirmed: false,
        recovered: true,
      })
    ).result;
    const confirmedIncident = (
      await fixture.sdk.call(SpecOperations.incidentRecord, {
        requestKey: crypto.randomUUID(),
        specId: spec.id,
        summary: mode === "resolved" ? "Rollback verified" : "Deployment failed",
        outcomeConfirmed: true,
        recovered: mode === "resolved",
      })
    ).result;
    spec = (
      await fixture.sdk.call(SpecOperations.update, {
        id: spec.id,
        expectedRevision: spec.revision,
        requestKey: crypto.randomUUID(),
        title: spec.title,
        summary: spec.summary,
        acceptanceCriteria: [...spec.acceptanceCriteria, "New criterion invalidates approval"],
      })
    ).result;
    const trace = (await fixture.sdk.call(SpecOperations.trace, { id: spec.id })).result;
    const specsListed = (await fixture.sdk.call(SpecOperations.list, {})).result;
    const superseded = (
      await fixture.sdk.call(SpecOperations.transition, {
        id: spec.id,
        expectedRevision: spec.revision,
        requestKey: crypto.randomUUID(),
        action: mode === "resolved" ? "supersede" : "archive",
      })
    ).result;
    return {
      unapprovedBacklog,
      unapprovedRelease,
      competingWinners: competingEdits.filter((entry) => entry === null).length,
      blockedHighPriority,
      runningPreserved,
      unblockedState: secondTask.state,
      incompleteRelease,
      releasePub: release.publicationState,
      uncertainState: uncertainIncident.state,
      confirmedState: confirmedIncident.state,
      criteriaResetState: spec.state,
      allBacklogStale: trace.backlog.every((item) => item.stale),
      traceReleases: trace.releases.length,
      traceIncidents: trace.incidents.length,
      specsListed: specsListed.length,
      finalSpecState: superseded.state,
    };
  });
}

export async function channelsAndBoardsJourney(mode: string) {
  return usingDelivery(async (fixture) => {
    const channel = (
      await fixture.sdk.call(SpaceOperations.channelCreate, {
        requestKey: crypto.randomUUID(),
        title: `Problem channel ${mode}`,
        members: [fixture.peer.identityId],
      })
    ).result;
    const firstMsg = (
      await fixture.sdk.call(SpaceOperations.channelPost, {
        channelId: channel.id,
        requestKey: crypto.randomUUID(),
        body: "Initial plan posted.",
        attachments: [{ id: crypto.randomUUID(), label: "plan.md", digest: "e".repeat(64) }],
      })
    ).result;
    const secondMsg = (
      await fixture.peerSdk.call(SpaceOperations.channelPost, {
        channelId: channel.id,
        requestKey: crypto.randomUUID(),
        threadId: firstMsg.id,
        body: "Found duplicate row edge case.",
      })
    ).result;
    const replayed = ChannelViewResultSchema.parse(
      (
        await fixture.client.callTool({
          name: "channels_read",
          arguments: { channelId: channel.id, after: firstMsg.sequence },
        })
      ).structuredContent,
    ).result;
    const outsiderHidden = await codeOf(
      fixture.outsiderSdk.call(SpaceOperations.channelRead, { channelId: channel.id }),
    );
    const acked = (
      await fixture.peerSdk.call(SpaceOperations.channelAck, {
        channelId: channel.id,
        requestKey: crypto.randomUUID(),
        sequence: secondMsg.sequence,
      })
    ).result;
    const boardReply = await fixture.client.callTool({
      name: "boards_create",
      arguments: {
        requestKey: crypto.randomUUID(),
        title: `Problem board ${mode}`,
        members: [fixture.peer.identityId],
      },
    });
    let board = BoardResultSchema.parse(boardReply.structuredContent).result;
    board = (
      await fixture.sdk.call(SpaceOperations.boardUpdate, {
        id: board.id,
        expectedRevision: board.revision,
        requestKey: crypto.randomUUID(),
        kind: "evidence",
        personaLabel: "Builder",
        content: "Submitted candidate with tests.",
        candidateDigest: "f".repeat(64),
      })
    ).result;
    const evidenceEntryId = board.entries[0]?.id ?? crypto.randomUUID();
    const concurrentBoard = await mapCapped(["Reviewer A", "Reviewer B"], 2, (personaLabel) =>
      codeOf(
        fixture.sdk.call(SpaceOperations.boardUpdate, {
          id: board.id,
          expectedRevision: board.revision,
          requestKey: crypto.randomUUID(),
          kind: "challenge",
          personaLabel,
          targetEntryId: evidenceEntryId,
          content: "Self review under renamed persona.",
          candidateDigest: "f".repeat(64),
        }),
      ),
    );
    board = (await fixture.sdk.call(SpaceOperations.boardRead, { id: board.id })).result;
    const selfRenameIndependent = board.entries[1]?.independentReview ?? true;
    board = (
      await fixture.peerSdk.call(SpaceOperations.boardUpdate, {
        id: board.id,
        expectedRevision: board.revision,
        requestKey: crypto.randomUUID(),
        kind: "dispute",
        personaLabel: "Independent challenger",
        targetEntryId: evidenceEntryId,
        content: "Disputed edge case with failing test.",
        candidateDigest: "f".repeat(64),
      })
    ).result;
    const peerDisputeIndependent = board.entries[2]?.independentReview ?? false;
    const boardsListed = (await fixture.peerSdk.call(SpaceOperations.boardList, {})).result;
    const outsiderBoardHidden = await codeOf(
      fixture.outsiderSdk.call(SpaceOperations.boardRead, { id: board.id }),
    );
    return {
      replayedCount: replayed.messages.length,
      replayedBody: replayed.messages[0]?.body ?? "",
      outsiderHidden,
      ackReviewAccepted: acked.receipts[0]?.reviewAccepted ?? true,
      concurrentWinners: concurrentBoard.filter((entry) => entry === null).length,
      selfRenameIndependent,
      peerDisputeIndependent,
      boardsListed: boardsListed.length,
      outsiderBoardHidden,
    };
  });
}

export async function postForm(base: URL, operation: string, fields: Record<string, string>) {
  return fetch(new URL(`/dashboard/${operation}`, base), {
    method: "POST",
    redirect: "manual",
    headers: {
      origin: base.origin,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams(fields),
  });
}

export async function workspaceDashboardJourney(mode: string) {
  return usingDelivery(async (fixture) => {
    const campaignPost = await postForm(fixture.server.url, CampaignOperations.create, {
      requestKey: crypto.randomUUID(),
      title: `UI Campaign ${mode}`,
      repository: "titan-nano",
      goal: "Verify UI campaign creation",
      acceptanceRules: "Rule one\nRule two",
      budgetLimit: "50",
    });
    const campaignHtml = await (
      await fetch(
        new URL(
          campaignPost.headers.get("location") ?? "/dashboard?view=campaigns",
          fixture.server.url,
        ),
      )
    ).text();
    const specPost = await postForm(fixture.server.url, SpecOperations.create, {
      requestKey: crypto.randomUUID(),
      title: `UI Spec ${mode}`,
      summary: "Verify UI spec creation",
      acceptanceCriteria: "Criterion one\nCriterion two",
    });
    const specHtml = await (
      await fetch(
        new URL(specPost.headers.get("location") ?? "/dashboard?view=specs", fixture.server.url),
      )
    ).text();
    const boardPost = await postForm(fixture.server.url, SpaceOperations.boardCreate, {
      requestKey: crypto.randomUUID(),
      title: `UI Board ${mode}`,
    });
    const boardLocation = boardPost.headers.get("location") ?? "/dashboard?view=boards";
    const boardId = new URL(boardLocation, fixture.server.url).searchParams.get("id") ?? "";
    await fixture.sdk.call(SpaceOperations.boardUpdate, {
      id: boardId,
      expectedRevision: 1,
      requestKey: crypto.randomUUID(),
      kind: "hypothesis",
      content: "Check dashboard board entry rendering.",
    });
    const boardHtml = await (await fetch(new URL(boardLocation, fixture.server.url))).text();
    const emptyCampaigns = await (
      await fetch(new URL("/dashboard?view=campaigns", fixture.server.url))
    ).text();
    const emptySpecs = await (
      await fetch(new URL("/dashboard?view=specs", fixture.server.url))
    ).text();
    const emptyBoards = await (
      await fetch(new URL("/dashboard?view=boards", fixture.server.url))
    ).text();
    const aboutHtml = await (
      await fetch(new URL("/dashboard?view=about", fixture.server.url))
    ).text();
    const dupForm = await fetch(
      new URL(`/dashboard/${SpaceOperations.boardCreate}`, fixture.server.url),
      {
        method: "POST",
        headers: {
          origin: fixture.server.url.origin,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: "title=a&title=b",
      },
    );
    return {
      campaignStatus: campaignPost.status,
      campaignShown: campaignHtml.includes(`UI Campaign ${mode}`),
      specStatus: specPost.status,
      specShown: specHtml.includes(`UI Spec ${mode}`),
      boardStatus: boardPost.status,
      boardShown: boardHtml.includes("Check dashboard board entry rendering."),
      listsLoaded:
        emptyCampaigns.includes(`UI Campaign ${mode}`) &&
        emptySpecs.includes(`UI Spec ${mode}`) &&
        emptyBoards.includes(`UI Board ${mode}`) &&
        aboutHtml.includes("Titan"),
      dupStatus: dupForm.status,
    };
  });
}

export async function replayAndConflictGuards(mode: string) {
  return usingDelivery(async (fixture) => {
    const specKey = crypto.randomUUID();
    const spec = (
      await fixture.sdk.call(SpecOperations.create, {
        requestKey: specKey,
        title: `Guard spec ${mode}`,
        summary: "Guard replay",
        acceptanceCriteria: ["C1"],
      })
    ).result;
    const specReplay = (
      await fixture.sdk.call(SpecOperations.create, {
        requestKey: specKey,
        title: `Guard spec ${mode}`,
        summary: "Guard replay",
        acceptanceCriteria: ["C1"],
      })
    ).result;
    const specReplayConflict = await codeOf(
      fixture.sdk.call(SpecOperations.create, {
        requestKey: specKey,
        title: `Changed spec ${mode}`,
        summary: "Different",
        acceptanceCriteria: ["C1"],
      }),
    );
    const staleTransition = await codeOf(
      fixture.sdk.call(SpecOperations.transition, {
        id: spec.id,
        expectedRevision: 9,
        requestKey: crypto.randomUUID(),
        action: "approve",
      }),
    );
    const approved = (
      await fixture.sdk.call(SpecOperations.transition, {
        id: spec.id,
        expectedRevision: spec.revision,
        requestKey: crypto.randomUUID(),
        action: "approve",
      })
    ).result;
    const item = (
      await fixture.sdk.call(SpecOperations.backlogCreate, {
        requestKey: crypto.randomUUID(),
        specId: approved.id,
        title: "Guard task",
        rank: 5,
        rationale: "Check stale reorder",
      })
    ).result;
    const stalePriority = await codeOf(
      fixture.sdk.call(SpecOperations.backlogPrioritize, {
        id: item.id,
        expectedRevision: 9,
        requestKey: crypto.randomUUID(),
        rank: 1,
        reason: "Stale",
      }),
    );
    const chanKey = crypto.randomUUID();
    const chan = (
      await fixture.sdk.call(SpaceOperations.channelCreate, {
        requestKey: chanKey,
        title: `Guard chan ${mode}`,
      })
    ).result;
    const chanReplay = (
      await fixture.sdk.call(SpaceOperations.channelCreate, {
        requestKey: chanKey,
        title: `Guard chan ${mode}`,
      })
    ).result;
    const chanReplayConflict = await codeOf(
      fixture.sdk.call(SpaceOperations.channelCreate, {
        requestKey: chanKey,
        title: `Different chan ${mode}`,
      }),
    );
    return {
      specReplayed: specReplay.id === spec.id,
      specReplayConflict,
      staleTransition,
      stalePriority,
      chanReplayed: chanReplay.id === chan.id,
      chanReplayConflict,
    };
  });
}
