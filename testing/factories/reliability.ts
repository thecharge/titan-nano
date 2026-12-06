import { createHash } from "node:crypto";
import { CauseDomain, ReliabilityOperations } from "@titan/constants";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function digestOf(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export async function formalSolverAndScopedMergeJourney() {
  return usingDelivery(async (fixture) => {
    const verified = (
      await fixture.sdk.call(ReliabilityOperations.solveFormal, {
        baseClauses: [
          ["a", "b"],
          ["!a", "c"],
        ],
        candidateClauses: [["b", "c"]],
      })
    ).result;
    const contradictoryBase = (
      await fixture.sdk.call(ReliabilityOperations.solveFormal, {
        baseClauses: [["p"], ["!p"]],
        candidateClauses: [["q"]],
      })
    ).result;
    const contradictoryCandidate = (
      await fixture.sdk.call(ReliabilityOperations.solveFormal, {
        baseClauses: [["p"]],
        candidateClauses: [["!p"]],
      })
    ).result;
    const unsupportedQuantifier = (
      await fixture.sdk.call(ReliabilityOperations.solveFormal, {
        baseClauses: [["for all x"]],
        candidateClauses: [["p"]],
      })
    ).result;
    const resourceLimited = (
      await fixture.sdk.call(ReliabilityOperations.solveFormal, {
        baseClauses: [["v1", "v2"]],
        candidateClauses: [["v3"]],
        maxVariables: 1,
      })
    ).result;
    const timedOut = (
      await fixture.sdk.call(ReliabilityOperations.solveFormal, {
        baseClauses: [["a"]],
        candidateClauses: [["b"]],
        timeoutMs: 80,
        simulateSpinMs: 400,
      })
    ).result;

    const sameDigest = digestOf("shared-architecture-note-body");
    const regKey = crypto.randomUUID();
    const first = (
      await fixture.sdk.call(ReliabilityOperations.registerContent, {
        requestKey: regKey,
        scopeKey: "project:alpha",
        contentDigest: sameDigest,
        title: "Alpha Architecture Note",
      })
    ).result;
    const firstReplay = (
      await fixture.sdk.call(ReliabilityOperations.registerContent, {
        requestKey: regKey,
        scopeKey: "project:alpha",
        contentDigest: sameDigest,
        title: "Alpha Architecture Note",
      })
    ).result;
    const exactRetry = (
      await fixture.sdk.call(ReliabilityOperations.registerContent, {
        requestKey: crypto.randomUUID(),
        scopeKey: "project:alpha",
        contentDigest: sameDigest,
        title: "Alpha Architecture Note Retry",
      })
    ).result;
    const otherProject = (
      await fixture.sdk.call(ReliabilityOperations.registerContent, {
        requestKey: crypto.randomUUID(),
        scopeKey: "project:beta",
        contentDigest: sameDigest,
        title: "Beta Private Copy",
      })
    ).result;

    const sameItemCode = await codeOf(
      fixture.sdk.call(ReliabilityOperations.mergePlan, {
        requestKey: crypto.randomUUID(),
        scopeKey: "project:alpha",
        sourceItemId: first.itemId,
        targetItemId: first.itemId,
        rationale: "Invalid self merge",
        undoSnapshot: "snapshot-0",
      }),
    );

    const planKey = crypto.randomUUID();
    const plan = (
      await fixture.sdk.call(ReliabilityOperations.mergePlan, {
        requestKey: planKey,
        scopeKey: "project:alpha",
        sourceItemId: first.itemId,
        targetItemId: otherProject.itemId,
        retainedLinks: ["backlink:spec-1", "backlink:spec-1"],
        rationale: "Reviewed merge keeping retained links",
        undoSnapshot: "snapshot-before-merge-v1",
      })
    ).result;
    const planReplay = (
      await fixture.sdk.call(ReliabilityOperations.mergePlan, {
        requestKey: planKey,
        scopeKey: "project:alpha",
        sourceItemId: first.itemId,
        targetItemId: otherProject.itemId,
        retainedLinks: ["backlink:spec-1", "backlink:spec-1"],
        rationale: "Reviewed merge keeping retained links",
        undoSnapshot: "snapshot-before-merge-v1",
      })
    ).result;

    const prematureUndoCode = await codeOf(
      fixture.sdk.call(ReliabilityOperations.mergeUndo, {
        requestKey: crypto.randomUUID(),
        planId: plan.id,
        expectedRevision: plan.revision,
      }),
    );

    const applyKey = crypto.randomUUID();
    const applied = (
      await fixture.sdk.call(ReliabilityOperations.mergeApply, {
        requestKey: applyKey,
        planId: plan.id,
        expectedRevision: plan.revision,
      })
    ).result;
    const applyReplay = (
      await fixture.sdk.call(ReliabilityOperations.mergeApply, {
        requestKey: applyKey,
        planId: plan.id,
        expectedRevision: plan.revision,
      })
    ).result;

    const undone = (
      await fixture.sdk.call(ReliabilityOperations.mergeUndo, {
        requestKey: crypto.randomUUID(),
        planId: applied.id,
        expectedRevision: applied.revision,
      })
    ).result;
    const missingPlanCode = await codeOf(
      fixture.sdk.call(ReliabilityOperations.mergeApply, {
        requestKey: crypto.randomUUID(),
        planId: crypto.randomUUID(),
        expectedRevision: 1,
      }),
    );
    const digestMismatchCode = await codeOf(
      fixture.sdk.call(ReliabilityOperations.mergePlan, {
        requestKey: planKey,
        scopeKey: "project:beta",
        sourceItemId: first.itemId,
        targetItemId: otherProject.itemId,
        rationale: "Conflicting digest on reused key",
        undoSnapshot: "snapshot-other",
      }),
    );

    return {
      verifiedVerdict: verified.verdict,
      verifiedIsolated: verified.isolatedProcess,
      contradictoryBaseVerdict: contradictoryBase.verdict,
      contradictoryCandidateVerdict: contradictoryCandidate.verdict,
      unsupportedQuantifierVerdict: unsupportedQuantifier.verdict,
      resourceLimitedVerdict: resourceLimited.verdict,
      timedOutVerdict: timedOut.verdict,
      firstDeduplicated: first.deduplicated,
      firstReplayMatches: firstReplay.itemId === first.itemId,
      exactRetryDeduplicated: exactRetry.deduplicated,
      exactRetrySameItem: exactRetry.itemId === first.itemId,
      otherProjectDeduplicated: otherProject.deduplicated,
      otherProjectSeparateItem: otherProject.itemId !== first.itemId,
      sameItemCode,
      planReplayMatches: planReplay.id === plan.id,
      planRetainedLinks: plan.retainedLinks.length,
      prematureUndoCode,
      appliedStatus: applied.status,
      applyReplayMatches: applyReplay.revision === applied.revision,
      undoneStatus: undone.status,
      missingPlanCode,
      digestMismatchCode,
    };
  });
}

export async function deadLetterReplayAndCauseLoopJourney() {
  return usingDelivery(async (fixture) => {
    const recKey = crypto.randomUUID();
    const attempt1 = (
      await fixture.sdk.call(ReliabilityOperations.jobRecord, {
        requestKey: recKey,
        effectKey: "effect-webhook-sync-42",
        title: "Sync external release status",
        requiredGrants: ["jobs:replay", "repo:write"],
        maxAttempts: 2,
        errorMessage: "temporary-503-upstream",
      })
    ).result;
    const attempt1Replay = (
      await fixture.sdk.call(ReliabilityOperations.jobRecord, {
        requestKey: recKey,
        effectKey: "effect-webhook-sync-42",
        title: "Sync external release status",
        requiredGrants: ["jobs:replay", "repo:write"],
        maxAttempts: 2,
        errorMessage: "temporary-503-upstream",
      })
    ).result;
    const attempt2 = (
      await fixture.sdk.call(ReliabilityOperations.jobRecord, {
        requestKey: crypto.randomUUID(),
        jobId: attempt1.id,
        effectKey: "effect-webhook-sync-42",
        title: "Sync external release status",
        maxAttempts: 2,
        errorMessage: "exhausted-upstream-timeout",
      })
    ).result;

    const deniedJob = (
      await fixture.sdk.call(ReliabilityOperations.jobRecord, {
        requestKey: crypto.randomUUID(),
        effectKey: "effect-denied-grant-check",
        title: "Denied replay target",
        requiredGrants: ["jobs:replay", "repo:write"],
        maxAttempts: 1,
        errorMessage: "exhausted-immediately",
      })
    ).result;
    const deniedReplayCode = await codeOf(
      fixture.sdk.call(ReliabilityOperations.jobReplay, {
        requestKey: crypto.randomUUID(),
        jobId: deniedJob.id,
        expectedRevision: deniedJob.revision,
        callerGrants: ["jobs:replay"],
      }),
    );
    const staleReplayCode = await codeOf(
      fixture.sdk.call(ReliabilityOperations.jobReplay, {
        requestKey: crypto.randomUUID(),
        jobId: attempt2.id,
        expectedRevision: 99,
        callerGrants: ["jobs:replay", "repo:write"],
      }),
    );
    const missingJobCode = await codeOf(
      fixture.sdk.call(ReliabilityOperations.jobReplay, {
        requestKey: crypto.randomUUID(),
        jobId: crypto.randomUUID(),
        expectedRevision: 1,
        callerGrants: ["jobs:replay", "repo:write"],
      }),
    );

    const replayKey = crypto.randomUUID();
    const replayed = (
      await fixture.sdk.call(ReliabilityOperations.jobReplay, {
        requestKey: replayKey,
        jobId: attempt2.id,
        expectedRevision: attempt2.revision,
        callerGrants: ["jobs:replay", "repo:write"],
        succeed: false,
      })
    ).result;
    const replayedIdempotent = (
      await fixture.sdk.call(ReliabilityOperations.jobReplay, {
        requestKey: replayKey,
        jobId: attempt2.id,
        expectedRevision: attempt2.revision,
        callerGrants: ["jobs:replay", "repo:write"],
        succeed: false,
      })
    ).result;
    const succeeded = (
      await fixture.sdk.call(ReliabilityOperations.jobReplay, {
        requestKey: crypto.randomUUID(),
        jobId: replayed.id,
        expectedRevision: replayed.revision,
        callerGrants: ["jobs:replay", "repo:write"],
        succeed: true,
      })
    ).result;
    const listedJobs = (await fixture.sdk.call(ReliabilityOperations.jobsList, { limit: 20 }))
      .result;

    const selfChainId = crypto.randomUUID();
    const step1Key = crypto.randomUUID();
    const selfStep1 = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: step1Key,
        chainId: selfChainId,
        domain: CauseDomain.knowledge,
        serverId: "titan-primary",
        targetKey: "knowledge:doc-1",
        nowMs: 1000,
      })
    ).result;
    const selfStep1Replay = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: step1Key,
        chainId: selfChainId,
        domain: CauseDomain.knowledge,
        serverId: "titan-primary",
        targetKey: "knowledge:doc-1",
        nowMs: 1000,
      })
    ).result;
    const selfLoop = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: crypto.randomUUID(),
        chainId: selfChainId,
        domain: CauseDomain.knowledge,
        serverId: "titan-primary",
        targetKey: "knowledge:doc-1",
        nowMs: 1100,
      })
    ).result;
    const repeatLimit = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: crypto.randomUUID(),
        chainId: selfChainId,
        domain: CauseDomain.knowledge,
        serverId: "titan-primary",
        targetKey: "knowledge:doc-1",
        maxRepeats: 1,
        nowMs: 1200,
      })
    ).result;

    const fedChainId = crypto.randomUUID();
    await fixture.sdk.call(ReliabilityOperations.causeCheck, {
      requestKey: crypto.randomUUID(),
      chainId: fedChainId,
      domain: CauseDomain.federation,
      serverId: "server-east",
      targetKey: "sync:item-9",
      nowMs: 2000,
    });
    await fixture.sdk.call(ReliabilityOperations.causeCheck, {
      requestKey: crypto.randomUUID(),
      chainId: fedChainId,
      domain: CauseDomain.federation,
      serverId: "server-west",
      targetKey: "sync:item-9",
      nowMs: 2100,
    });
    const crossServerLoop = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: crypto.randomUUID(),
        chainId: fedChainId,
        domain: CauseDomain.federation,
        serverId: "server-east",
        targetKey: "sync:item-9",
        nowMs: 2200,
      })
    ).result;

    const emulatedRecursive = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: crypto.randomUUID(),
        chainId: fedChainId,
        domain: CauseDomain.workflow,
        serverId: "server-east",
        targetKey: "sync:item-9",
        emulate: true,
        nowMs: 2300,
      })
    ).result;
    const depthLimit = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: crypto.randomUUID(),
        chainId: fedChainId,
        domain: CauseDomain.automation,
        serverId: "server-north",
        targetKey: "auto:step-3",
        maxDepth: 2,
        nowMs: 2400,
      })
    ).result;
    const stepsLimit = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: crypto.randomUUID(),
        chainId: fedChainId,
        domain: CauseDomain.ingestion,
        serverId: "server-south",
        targetKey: "ingest:step-3",
        maxDepth: 10,
        maxSteps: 2,
        nowMs: 2500,
      })
    ).result;
    const timeLimit = (
      await fixture.sdk.call(ReliabilityOperations.causeCheck, {
        requestKey: crypto.randomUUID(),
        chainId: fedChainId,
        domain: CauseDomain.workflow,
        serverId: "server-south",
        targetKey: "wf:late",
        maxElapsedMs: 100,
        nowMs: 9000,
      })
    ).result;

    return {
      attempt1State: attempt1.state,
      attempt1ReplayMatches: attempt1Replay.id === attempt1.id,
      attempt2State: attempt2.state,
      attempt2Attempts: attempt2.attempts,
      deniedReplayCode,
      staleReplayCode,
      missingJobCode,
      replayedState: replayed.state,
      replayedEffectKeyPreserved: replayed.effectKey === attempt1.effectKey,
      replayedIdempotentMatches: replayedIdempotent.revision === replayed.revision,
      succeededState: succeeded.state,
      succeededLastError: succeeded.lastError,
      listedJobCount: listedJobs.length,
      selfStep1Admitted: selfStep1.admitted,
      selfStep1ReplayMatches: selfStep1Replay.steps === selfStep1.steps,
      selfLoopAdmitted: selfLoop.admitted,
      selfLoopReason: selfLoop.reason,
      repeatLimitReason: repeatLimit.reason,
      crossServerLoopAdmitted: crossServerLoop.admitted,
      crossServerLoopReason: crossServerLoop.reason,
      emulatedFlag: emulatedRecursive.emulated,
      emulatedReason: emulatedRecursive.reason,
      depthLimitReason: depthLimit.reason,
      stepsLimitReason: stepsLimit.reason,
      timeLimitReason: timeLimit.reason,
    };
  });
}
