import {
  ArbitrationDecision,
  BoardEntryKind,
  CatalogKind,
  ChallengeVerdict,
  FederationLinkState,
  FederationMode,
  FederationOperations,
  FederationTools,
  GraphVisibility,
  OperationName,
  RunOperations,
  SpaceOperations,
} from "@titan/constants";
import { TitanClient } from "@titan/sdk";
import { FederationListResultSchema, FederationReplicateResultSchema } from "@titan/types";
import { mcpClient, serverFixture } from "./server.ts";
import { usingDelivery } from "./workspace-delivery.ts";

async function expectRejection(work: () => Promise<unknown>): Promise<string> {
  try {
    await work();
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export async function runThreeLiveTitansFederationE2E() {
  const coordinator = await serverFixture();
  const hostedPeer = await serverFixture();
  const localPeer = await serverFixture();
  const hostedMcp = await mcpClient(hostedPeer.server.url);
  const localMcp = await mcpClient(localPeer.server.url);
  try {
    const coordSdk = new TitanClient({ origin: coordinator.server.url.origin });
    const hostedSdk = new TitanClient({ origin: hostedPeer.server.url.origin });
    const localSdk = new TitanClient({ origin: localPeer.server.url.origin });

    const coordNode = (
      await coordSdk.call(FederationOperations.join, {
        requestKey: "live-coord-join",
        orgId: "titan-root-org",
        name: "coordinator-titan",
        mode: FederationMode.hosted,
        isCoordinator: true,
      })
    ).result;
    const hostedNode = (
      await hostedSdk.call(FederationOperations.join, {
        requestKey: "live-hosted-join",
        orgId: "titan-root-org",
        name: "hosted-peer-titan",
        mode: FederationMode.hosted,
        isCoordinator: false,
      })
    ).result;
    const localNode = (
      await localSdk.call(FederationOperations.join, {
        requestKey: "live-local-join",
        orgId: "titan-root-org",
        name: "local-mac-titan",
        mode: FederationMode.local,
        isCoordinator: false,
      })
    ).result;

    await coordSdk.call(FederationOperations.sync, {
      requestKey: "live-coord-shared",
      nodeId: coordNode.id,
      title: "Shared architecture specification",
      visibility: GraphVisibility.shared,
      coordinatorTerm: 1,
    });
    await coordSdk.call(FederationOperations.sync, {
      requestKey: "live-coord-private",
      nodeId: coordNode.id,
      title: "Private local draft note",
      visibility: GraphVisibility.private,
      coordinatorTerm: 1,
    });

    const traceId = "abcdef0123456789abcdef0123456789";
    const traceparent = `00-${traceId}-1122334455667788-01`;

    const repHosted = FederationReplicateResultSchema.parse(
      await coordSdk.call(FederationOperations.replicate, {
        requestKey: "rep-to-hosted-1",
        localNodeId: coordNode.id,
        remotePeerOrigin: hostedPeer.server.url.origin,
        remoteNodeId: hostedNode.id,
        traceparent,
      }),
    ).result;

    const repLocal = FederationReplicateResultSchema.parse(
      await coordSdk.call(FederationOperations.replicate, {
        requestKey: "rep-to-local-1",
        localNodeId: coordNode.id,
        remotePeerOrigin: localPeer.server.url.origin,
        remoteNodeId: localNode.id,
      }),
    ).result;

    const hostedMcpRaw = await hostedMcp.callTool({
      name: FederationTools[FederationOperations.list],
      arguments: {},
    });
    const hostedMcpState = FederationListResultSchema.parse(hostedMcpRaw.structuredContent).result;
    const localMcpRaw = await localMcp.callTool({
      name: FederationTools[FederationOperations.list],
      arguments: {},
    });
    const localMcpState = FederationListResultSchema.parse(localMcpRaw.structuredContent).result;

    const hostedDashHtml = await (
      await fetch(new URL("/dashboard?view=orgs", hostedPeer.server.url))
    ).text();

    await hostedSdk.call(FederationOperations.succeed, {
      requestKey: "hosted-succeed-term2",
      nodeId: hostedNode.id,
      expectedRevision: hostedNode.revision,
      newTerm: 2,
    });
    const staleReplication = FederationReplicateResultSchema.parse(
      await coordSdk.call(FederationOperations.replicate, {
        requestKey: "rep-stale-term-after-partition",
        localNodeId: coordNode.id,
        remotePeerOrigin: hostedPeer.server.url.origin,
        remoteNodeId: hostedNode.id,
        traceparent,
      }),
    ).result;

    const missingNodeError = await expectRejection(() =>
      coordSdk.call(FederationOperations.replicate, {
        requestKey: "rep-missing-node",
        localNodeId: crypto.randomUUID(),
        remotePeerOrigin: localPeer.server.url.origin,
        remoteNodeId: localNode.id,
      }),
    );

    await coordSdk.call(FederationOperations.linkState, {
      requestKey: "coord-revoke-link",
      nodeId: coordNode.id,
      expectedRevision: coordNode.revision,
      linkState: FederationLinkState.revoked,
    });
    const revokedError = await expectRejection(() =>
      coordSdk.call(FederationOperations.replicate, {
        requestKey: "rep-after-revoke",
        localNodeId: coordNode.id,
        remotePeerOrigin: localPeer.server.url.origin,
        remoteNodeId: localNode.id,
      }),
    );

    return {
      threeDistinctPorts:
        new Set([coordinator.server.port, hostedPeer.server.port, localPeer.server.port]).size ===
        3,
      repHostedReplicated: repHosted.replicated,
      repHostedSkippedPrivate: repHosted.skippedPrivate,
      repHostedTraceparent: repHosted.traceparent,
      repLocalReplicated: repLocal.replicated,
      repLocalSkippedPrivate: repLocal.skippedPrivate,
      hostedSharedTitles: hostedMcpState.graph.map((entry) => entry.title),
      localSharedTitles: localMcpState.graph.map((entry) => entry.title),
      hostedHasPrivateLeak: hostedMcpState.graph.some((entry) =>
        entry.title.includes("Private local draft"),
      ),
      localHasPrivateLeak: localMcpState.graph.some((entry) =>
        entry.title.includes("Private local draft"),
      ),
      hostedDashboardShowsShared: hostedDashHtml.includes("Shared architecture specification"),
      staleRejectedCount: staleReplication.rejected,
      missingNodeRejected: missingNodeError.length > 0,
      revokedRejected: revokedError.length > 0,
    };
  } finally {
    await hostedMcp.close();
    await localMcp.close();
    await coordinator.close();
    await hostedPeer.close();
    await localPeer.close();
  }
}

export async function runThreePersonChallengedMultiplayerE2E() {
  return usingDelivery(async (fixture) => {
    const board = (
      await fixture.sdk.call(SpaceOperations.boardCreate, {
        requestKey: "mp-board-create",
        title: "Three-Person Release Review Board",
        members: [fixture.peer.identityId],
      })
    ).result;
    const rev2 = (
      await fixture.sdk.call(SpaceOperations.boardUpdate, {
        requestKey: "mp-board-owner",
        id: board.id,
        expectedRevision: board.revision,
        kind: BoardEntryKind.hypothesis,
        personaLabel: "Architect",
        content: "Propose multi-Titan replication protocol with strict private boundaries.",
      })
    ).result;
    const rev3 = (
      await fixture.peerSdk.call(SpaceOperations.boardUpdate, {
        requestKey: "mp-board-peer",
        id: board.id,
        expectedRevision: rev2.revision,
        kind: BoardEntryKind.evidence,
        personaLabel: "Independent Reviewer",
        content:
          "Verified all 3 Titan servers exchange shared records without leaking private notes.",
      })
    ).result;
    const staleBoardError = await expectRejection(() =>
      fixture.sdk.call(SpaceOperations.boardUpdate, {
        requestKey: "mp-board-stale",
        id: board.id,
        expectedRevision: 1,
        kind: BoardEntryKind.decision,
        content: "Stale revision attempt",
      }),
    );
    const outsiderBoardError = await expectRejection(() =>
      fixture.outsiderSdk.call(SpaceOperations.boardRead, { id: board.id }),
    );

    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: "mp-skill",
        content: {
          kind: CatalogKind.skill,
          title: "Deliver and review feature",
          instructions: "Build and independently review.",
          dependencies: [],
          access: { projectId: null, readers: [fixture.peer.identityId] },
        },
      })
    ).result;
    const workflow = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: "mp-wf",
        content: {
          kind: CatalogKind.workflow,
          title: "Challenged multiplayer workflow",
          steps: [
            {
              key: "implement",
              skill: { id: skill.id, revision: skill.revision },
              persona: null,
              after: [],
              requireChallenge: true,
            },
          ],
          access: { projectId: null, readers: [fixture.peer.identityId] },
        },
      })
    ).result;
    const run = (
      await fixture.sdk.call(RunOperations.start, {
        requestKey: "mp-run-start",
        workflow: { id: workflow.id, revision: workflow.revision },
        participants: [fixture.peer.identityId],
        brief: "Ship multi-Titan federation with independent challenger review.",
        requireChallenge: true,
      })
    ).result;
    const sessionId = crypto.randomUUID();
    const claimed = (
      await fixture.sdk.call(RunOperations.claim, {
        requestKey: "mp-run-claim",
        id: run.id,
        expectedRevision: run.revision,
        step: "implement",
        sessionId,
        harness: "codex-author",
      })
    ).result;
    const token = claimed.steps[0]?.token ?? "";
    const finished = (
      await fixture.sdk.call(RunOperations.finish, {
        requestKey: "mp-run-finish",
        id: run.id,
        expectedRevision: claimed.revision,
        step: "implement",
        sessionId,
        token,
        success: true,
        output: "Implemented 3-server federation transport and passed all tests.",
      })
    ).result;
    const selfChallengeError = await expectRejection(() =>
      fixture.sdk.call(RunOperations.challenge, {
        requestKey: "mp-self-challenge",
        id: run.id,
        expectedRevision: finished.revision,
        step: "implement",
        candidateDigest: finished.steps[0]?.candidateDigest ?? "",
        verdict: ChallengeVerdict.passed,
        command: "bun test testing/e2e/server/live-multi-titan-federation.test.ts",
        evidence: "Attempted self-approval.",
      }),
    );
    const independentChallenge = (
      await fixture.peerSdk.call(RunOperations.challenge, {
        requestKey: "mp-peer-challenge",
        id: run.id,
        expectedRevision: finished.revision,
        step: "implement",
        candidateDigest: finished.steps[0]?.candidateDigest ?? "",
        verdict: ChallengeVerdict.passed,
        command: "bun test testing/e2e/server/live-multi-titan-federation.test.ts",
        evidence: "Independently verified 3-server federation transport and private boundary.",
      })
    ).result;
    const stepAccepted = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        requestKey: "mp-step-accept",
        id: run.id,
        expectedRevision: independentChallenge.revision,
        decision: ArbitrationDecision.accept,
        step: "implement",
        reason: "Step corroborated by independent challenger.",
      })
    ).result;
    const accepted = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        requestKey: "mp-owner-accept",
        id: run.id,
        expectedRevision: stepAccepted.revision,
        decision: ArbitrationDecision.accept,
        step: null,
        reason: "Accept run after independent challenger verdict passed.",
      })
    ).result;
    return {
      boardRevision: rev3.revision,
      boardEntries: rev3.entries.length,
      staleBoardRejected: staleBoardError.length > 0,
      outsiderBoardRejected: outsiderBoardError.length > 0,
      selfChallengeRejected: selfChallengeError.length > 0,
      finalRunState: accepted.state,
    };
  });
}
