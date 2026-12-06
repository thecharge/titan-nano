import { createHash } from "node:crypto";
import {
  BoardEntryKind,
  CalibrationOperations,
  CatalogKind,
  DirectiveKind,
  ExecutorBackend,
  ExecutorOperations,
  ExecutorStatus,
  FederationLinkState,
  FederationMode,
  FederationOperations,
  GateMode,
  GraphVisibility,
  KnowledgeScope,
  OperationName,
  PredictionLabel,
  RunOperations,
  SpaceOperations,
  SpecOperations,
  SpecTransitionAction,
  SteeringOperations,
  TrustState,
} from "@titan/constants";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export async function multiDisciplineAlignmentAndCalibrationJourney() {
  return usingDelivery(async (fixture) => {
    const dataset = (
      await fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        domain: "multi-discipline-delivery",
        evaluatorVersion: "eval-v1",
        cases: [
          { id: "c1", expected: true, provenance: "spec-review-1" },
          { id: "c2", expected: false, provenance: "spec-review-2" },
          { id: "c3", expected: true, provenance: "arch-review-1" },
          { id: "c4", expected: false, provenance: "security-review-1" },
        ],
      })
    ).result;
    const evaluated = (
      await fixture.sdk.call(CalibrationOperations.evaluate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: dataset.revision,
        evaluatorVersion: "eval-v1",
        predictions: [
          { caseId: "c1", predicted: PredictionLabel.accept },
          { caseId: "c2", predicted: PredictionLabel.reject },
          { caseId: "c3", predicted: PredictionLabel.accept },
          { caseId: "c4", predicted: PredictionLabel.reject },
        ],
      })
    ).result;
    const gate = (
      await fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: evaluated.id,
        expectedRevision: evaluated.revision,
        targetDomain: "multi-discipline-delivery",
        evaluatorVersion: "eval-v1",
        requestedMode: GateMode.advisory,
      })
    ).result;

    const session = (
      await fixture.sdk.call(SteeringOperations.open, {
        requestKey: crypto.randomUUID(),
        title: "Cross-Discipline Launch Alignment",
        objective: "Align product, architecture, engineering, and review before coding.",
        participants: [fixture.peer.identityId],
        planSteps: ["Product brief", "Architecture review", "Implementation", "Falsification"],
      })
    ).result;
    const spec = (
      await fixture.sdk.call(SpecOperations.create, {
        requestKey: crypto.randomUUID(),
        title: "Aligned Launch Spec",
        summary: "Shared contract approved across disciplines.",
        acceptanceCriteria: ["Evaluator calibrated", "Steering agreement active"],
      })
    ).result;
    const approvedSpec = (
      await fixture.sdk.call(SpecOperations.transition, {
        requestKey: crypto.randomUUID(),
        id: spec.id,
        expectedRevision: spec.revision,
        action: SpecTransitionAction.approve,
      })
    ).result;
    const item = (
      await fixture.sdk.call(SpecOperations.backlogCreate, {
        requestKey: crypto.randomUUID(),
        specId: approvedSpec.id,
        title: "Implement aligned launch module",
        rank: 1,
        rationale: "Assigned only after alignment and evaluator calibration.",
      })
    ).result;
    const dispatched = (
      await fixture.sdk.call(SpecOperations.backlogDispatch, {
        requestKey: crypto.randomUUID(),
        id: item.id,
        expectedRevision: item.revision,
        grantPresent: true,
        complete: false,
      })
    ).result;

    const redirected = (
      await fixture.sdk.call(SteeringOperations.direct, {
        requestKey: crypto.randomUUID(),
        id: session.id,
        expectedRevision: session.revision,
        kind: DirectiveKind.recalibrate,
        reason: "Product scope expanded to include multi-region failover.",
        revisedObjective: "Align all teams on multi-region failover before release.",
        nextSteps: ["Update spec", "Re-verify architecture", "Re-run falsification"],
      })
    ).result;
    const directiveId = redirected.directives[0]?.id ?? crypto.randomUUID();
    const acked = (
      await fixture.peerSdk.call(SteeringOperations.ack, {
        requestKey: crypto.randomUUID(),
        id: redirected.id,
        expectedRevision: redirected.revision,
        directiveId,
        attemptRevision: redirected.activeAttemptRevision,
        apply: true,
      })
    ).result;

    const recalibrated = (
      await fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        id: gate.id,
        expectedRevision: gate.revision,
        domain: "multi-discipline-delivery",
        evaluatorVersion: "eval-v2",
        cases: dataset.cases,
      })
    ).result;
    const drifted = (
      await fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: recalibrated.id,
        expectedRevision: recalibrated.revision,
        targetDomain: "multi-discipline-delivery",
        evaluatorVersion: "eval-v2",
        requestedMode: GateMode.advisory,
        observedErrorRate: 0.4,
      })
    ).result;

    return {
      gateMode: gate.gateMode,
      passedPolicy: evaluated.reports[0]?.passedPolicy ?? false,
      dispatchedState: dispatched.state,
      approvalsStaleAfterRedirect: redirected.approvalsStale,
      ackedRevisionAdvanced: acked.agreementRevision > session.agreementRevision,
      recalibrationRequiredAfterEvalChange:
        (recalibrated.reports[0]?.stale ?? false) && drifted.recalibrationRequired,
    };
  });
}

export async function threeHarnessesTwoUsersJourney() {
  return usingDelivery(async (fixture) => {
    const privateNote = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.knowledge,
          title: "Owner Private Draft Notes",
          claim: "Confidential planning thoughts never shared with peer or outsider.",
          scope: KnowledgeScope.user,
          ownerId: fixture.identity.identityId,
          projectId: null,
          sources: [],
          trust: TrustState.unassessed,
        },
      })
    ).result;
    const peerPrivateCode = await codeOf(
      fixture.peerSdk.call(OperationName.get, { id: privateNote.id }),
    );
    const outsiderPrivateCode = await codeOf(
      fixture.outsiderSdk.call(OperationName.get, { id: privateNote.id }),
    );

    const codex = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Codex Engineer Harness",
        backend: ExecutorBackend.codex,
        status: ExecutorStatus.online,
        capabilities: ["typescript", "test"],
        grants: ["repo:write"],
      })
    ).result;
    const claude = (
      await fixture.peerSdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Claude Reviewer Harness",
        backend: ExecutorBackend.claude,
        status: ExecutorStatus.online,
        capabilities: ["review", "falsification"],
        grants: ["repo:read"],
      })
    ).result;
    const antigravity = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Antigravity Architect Harness",
        backend: ExecutorBackend.antigravity,
        status: ExecutorStatus.online,
        capabilities: ["architecture", "steering"],
        grants: ["repo:write"],
      })
    ).result;

    const channel = (
      await fixture.sdk.call(SpaceOperations.channelCreate, {
        requestKey: crypto.randomUUID(),
        title: "Multiplayer Delivery Channel",
        members: [fixture.peer.identityId],
      })
    ).result;
    const ownerPost = (
      await fixture.sdk.call(SpaceOperations.channelPost, {
        requestKey: crypto.randomUUID(),
        channelId: channel.id,
        body: "Owner assigned Codex for implementation and Claude for independent challenge.",
      })
    ).result;
    const peerReply = (
      await fixture.peerSdk.call(SpaceOperations.channelPost, {
        requestKey: crypto.randomUUID(),
        channelId: channel.id,
        body: "Peer confirmed independent falsification criteria.",
      })
    ).result;

    const board = (
      await fixture.sdk.call(SpaceOperations.boardCreate, {
        requestKey: crypto.randomUUID(),
        title: "Multiplayer Problem Space",
        members: [fixture.peer.identityId],
      })
    ).result;
    const boardRev2 = (
      await fixture.sdk.call(SpaceOperations.boardUpdate, {
        requestKey: crypto.randomUUID(),
        id: board.id,
        expectedRevision: board.revision,
        kind: BoardEntryKind.decision,
        content: "Use atomic file-claim locks for parallel harness edits.",
      })
    ).result;
    const boardRev3 = (
      await fixture.peerSdk.call(SpaceOperations.boardUpdate, {
        requestKey: crypto.randomUUID(),
        id: boardRev2.id,
        expectedRevision: boardRev2.revision,
        kind: BoardEntryKind.challenge,
        content: "Verify lease fencing when an executor disconnects mid-task.",
      })
    ).result;

    const dep = sha256("multiplayer-dep-v1");
    const task = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "Deliver multiplayer feature",
        requiredCapabilities: ["typescript"],
        requiredGrants: ["repo:write"],
        fileClaims: ["packages/catalog/src/feature.ts"],
        dependencyDigest: dep,
      })
    ).result;
    const claimed = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: task.id,
        expectedRevision: task.revision,
        nowMs: 1000,
      })
    ).result;
    const completed = (
      await fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: crypto.randomUUID(),
        jobId: claimed.id,
        expectedRevision: claimed.revision,
        leaseToken: claimed.leaseToken ?? crypto.randomUUID(),
        candidateDigest: sha256("candidate-multiplayer-v1"),
        currentDependencyDigest: dep,
        commandEvidence: ["bun test => 100% pass"],
        nowMs: 2000,
      })
    ).result;

    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: "Multiplayer Skill",
          instructions: "Follow test evidence.",
          dependencies: [],
          access: { readers: [fixture.peer.identityId], writers: [], projectId: null },
        },
      })
    ).result;
    const builder = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.persona,
          title: "Builder Persona",
          objective: "Build carefully.",
          skills: [{ id: skill.id, revision: skill.revision }],
          access: { readers: [fixture.peer.identityId], writers: [], projectId: null },
        },
      })
    ).result;
    const reviewer = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.persona,
          title: "Independent Reviewer",
          objective: "Challenge independently.",
          skills: [{ id: skill.id, revision: skill.revision }],
          access: { readers: [fixture.peer.identityId], writers: [], projectId: null },
        },
      })
    ).result;
    const workflow = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.workflow,
          title: "Multiplayer Falsified Turn Workflow",
          steps: [
            {
              key: "deliver",
              skill: { id: skill.id, revision: skill.revision },
              persona: { id: builder.id, revision: builder.revision },
              after: [],
              challengers: [{ id: reviewer.id, revision: reviewer.revision }],
              requireChallenge: true,
            },
          ],
          access: { readers: [fixture.peer.identityId], writers: [], projectId: null },
        },
      })
    ).result;
    const started = (
      await fixture.sdk.call(RunOperations.start, {
        requestKey: crypto.randomUUID(),
        workflow: { id: workflow.id, revision: workflow.revision },
        participants: [fixture.peer.identityId],
        brief: "Multiplayer turn with independent reviewer falsification.",
        requireChallenge: true,
      })
    ).result;
    const sessionId = crypto.randomUUID();
    const stepClaim = (
      await fixture.sdk.call(RunOperations.claim, {
        requestKey: crypto.randomUUID(),
        id: started.id,
        step: "deliver",
        expectedRevision: started.revision,
        sessionId,
        harness: "Codex",
        leaseSeconds: 60,
      })
    ).result;
    const token = stepClaim.steps[0]?.token ?? crypto.randomUUID();
    const submitted = (
      await fixture.sdk.call(RunOperations.finish, {
        requestKey: crypto.randomUUID(),
        id: stepClaim.id,
        step: "deliver",
        expectedRevision: stepClaim.revision,
        sessionId,
        token,
        success: true,
        output: "Candidate submitted with command evidence.",
      })
    ).result;
    const candidateDigest = submitted.steps[0]?.candidateDigest ?? sha256("fallback");
    const challenged = (
      await fixture.peerSdk.call(RunOperations.challenge, {
        requestKey: crypto.randomUUID(),
        id: submitted.id,
        step: "deliver",
        expectedRevision: submitted.revision,
        candidateDigest,
        verdict: "passed",
        persona: { id: reviewer.id, revision: reviewer.revision },
        command: "bun test",
        evidence: "Independent verification passed with zero counterexamples.",
      })
    ).result;
    const stepAccepted = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        requestKey: crypto.randomUUID(),
        id: challenged.id,
        step: "deliver",
        expectedRevision: challenged.revision,
        decision: "accept",
        reason: "Corroborated by independent reviewer persona.",
      })
    ).result;
    const arbitrated = (
      await fixture.sdk.call(RunOperations.arbitrate, {
        requestKey: crypto.randomUUID(),
        id: stepAccepted.id,
        expectedRevision: stepAccepted.revision,
        decision: "accept",
        reason: "All steps accepted; emit delivery packet.",
      })
    ).result;

    const executorsHtml = await (
      await fetch(new URL("/dashboard?view=executors", fixture.server.url))
    ).text();
    const boardsHtml = await (
      await fetch(new URL(`/dashboard?view=boards&id=${board.id}`, fixture.server.url))
    ).text();

    return {
      peerPrivateCode,
      outsiderPrivateCode,
      harnessCount: [codex.id, claude.id, antigravity.id].length,
      peerReplyOrdered: BigInt(peerReply.sequence) > BigInt(ownerPost.sequence),
      boardEntriesCount: boardRev3.entries.length,
      executorCompletedValid: completed.reviewValid,
      runFinalState: arbitrated.state,
      dashboardShowsMultiplayer:
        executorsHtml.includes("Codex Engineer Harness") &&
        executorsHtml.includes("Claude Reviewer Harness") &&
        executorsHtml.includes("Antigravity Architect Harness") &&
        boardsHtml.includes("Multiplayer Problem Space"),
    };
  });
}

export async function threeTitansFederationAndDisconnectJourney() {
  return usingDelivery(async (fixture) => {
    const coord = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "acme-federated",
        name: "Hosted Coordinator Titan",
        mode: FederationMode.hosted,
        isCoordinator: true,
      })
    ).result;
    const east = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "acme-federated",
        name: "Titan East",
        mode: FederationMode.local,
        parentNodeId: coord.id,
      })
    ).result;
    const west = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "acme-federated",
        name: "Titan West",
        mode: FederationMode.local,
        parentNodeId: coord.id,
      })
    ).result;

    const synced = (
      await fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: east.id,
        title: "Federated Shared Knowledge Graph",
        visibility: GraphVisibility.shared,
        coordinatorTerm: coord.coordinatorTerm,
        cursor: 1,
        quorumAvailable: true,
      })
    ).result;

    const disconnectedWest = (
      await fixture.sdk.call(FederationOperations.linkState, {
        requestKey: crypto.randomUUID(),
        nodeId: west.id,
        expectedRevision: west.revision,
        linkState: FederationLinkState.revoked,
      })
    ).result;
    const noQuorumCode = await codeOf(
      fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: west.id,
        graphId: synced.id,
        expectedRevision: synced.revision,
        title: "Stale Offline Publish",
        visibility: GraphVisibility.shared,
        coordinatorTerm: coord.coordinatorTerm,
        cursor: 2,
        quorumAvailable: false,
      }),
    );

    const succeeded = (
      await fixture.sdk.call(FederationOperations.succeed, {
        requestKey: crypto.randomUUID(),
        nodeId: coord.id,
        expectedRevision: coord.revision,
        newTerm: coord.coordinatorTerm + 1,
      })
    ).result;
    const syncedTerm2 = (
      await fixture.sdk.call(FederationOperations.sync, {
        requestKey: crypto.randomUUID(),
        nodeId: east.id,
        graphId: synced.id,
        expectedRevision: synced.revision,
        title: "Federated Shared Knowledge Graph v2",
        visibility: GraphVisibility.shared,
        coordinatorTerm: succeeded.coordinatorTerm,
        cursor: 2,
        quorumAvailable: true,
      })
    ).result;
    const staleAuthorityCode = await codeOf(
      fixture.sdk.call(FederationOperations.retract, {
        requestKey: crypto.randomUUID(),
        graphId: syncedTerm2.id,
        expectedRevision: syncedTerm2.revision,
        coordinatorTerm: coord.coordinatorTerm,
      }),
    );
    const retracted = (
      await fixture.sdk.call(FederationOperations.retract, {
        requestKey: crypto.randomUUID(),
        graphId: syncedTerm2.id,
        expectedRevision: syncedTerm2.revision,
        coordinatorTerm: succeeded.coordinatorTerm,
      })
    ).result;

    const listed = (await fixture.sdk.call(FederationOperations.list, { limit: 20 })).result;
    return {
      nodeCount: listed.nodes.length,
      westDegraded: disconnectedWest.linkState === FederationLinkState.revoked,
      noQuorumCode,
      staleAuthorityCode,
      retractedFlag: retracted.retracted,
    };
  });
}
