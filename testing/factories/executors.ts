import { createHash } from "node:crypto";
import { ExecutorBackend, ExecutorOperations, ExecutorStatus } from "@titan/constants";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function digestOf(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

function runInjectedBackend(backend: string, title: string) {
  return {
    candidateDigest: digestOf(`${backend}:${title}:candidate`),
    commandEvidence: [`${backend} test --filter ${title} => exit 0`],
  };
}

export async function connectedExecutorsAndClaimsJourney() {
  return usingDelivery(async (fixture) => {
    const depDigest = digestOf("dependency-tree-v1");
    const codexKey = crypto.randomUUID();
    const codex = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: codexKey,
        name: "Local Codex Runner",
        backend: ExecutorBackend.codex,
        status: ExecutorStatus.online,
        capabilities: ["typescript", "bun-test"],
        grants: ["repo:write"],
      })
    ).result;
    const codexReplay = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: codexKey,
        name: "Local Codex Runner",
        backend: ExecutorBackend.codex,
        status: ExecutorStatus.online,
        capabilities: ["typescript", "bun-test"],
        grants: ["repo:write"],
      })
    ).result;
    const codexUpdated = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        name: "Local Codex Runner v2",
        backend: ExecutorBackend.codex,
        status: ExecutorStatus.online,
        capabilities: ["typescript", "bun-test"],
        grants: ["repo:write"],
      })
    ).result;
    const claude = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Remote Claude Runner",
        backend: ExecutorBackend.claude,
        status: ExecutorStatus.online,
        capabilities: ["typescript", "review"],
        grants: ["repo:write"],
      })
    ).result;
    const offline = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Absent Antigravity Runner",
        backend: ExecutorBackend.antigravity,
        status: ExecutorStatus.offline,
        capabilities: ["typescript"],
        grants: ["repo:write"],
      })
    ).result;

    const absentJob = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "absent-executor-pinned-task",
        targetExecutorId: offline.id,
        requiredCapabilities: ["typescript"],
        requiredGrants: ["repo:write"],
        fileClaims: ["src/offline.ts"],
        dependencyDigest: depDigest,
        budgetLimit: 10,
      })
    ).result;
    const absentClaimCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: offline.id,
        jobId: absentJob.id,
        expectedRevision: absentJob.revision,
      }),
    );
    const wrongTargetCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: absentJob.id,
        expectedRevision: absentJob.revision,
      }),
    );

    const enqueueKey = crypto.randomUUID();
    const jobA = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: enqueueKey,
        title: "codex-shared-file-task",
        requiredCapabilities: ["typescript", "bun-test"],
        requiredGrants: ["repo:write"],
        fileClaims: ["src/shared.ts", "src/a.ts"],
        dependencyDigest: depDigest,
        budgetLimit: 20,
      })
    ).result;
    const jobAReplay = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: enqueueKey,
        title: "codex-shared-file-task",
        requiredCapabilities: ["typescript", "bun-test"],
        requiredGrants: ["repo:write"],
        fileClaims: ["src/shared.ts", "src/a.ts"],
        dependencyDigest: depDigest,
        budgetLimit: 20,
      })
    ).result;
    const missingCapCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: claude.id,
        jobId: jobA.id,
        expectedRevision: jobA.revision,
      }),
    );

    const claimKey = crypto.randomUUID();
    const claimedA = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: claimKey,
        executorId: codex.id,
        jobId: jobA.id,
        expectedRevision: jobA.revision,
        leaseMs: 30000,
        nowMs: 1000,
      })
    ).result;
    const claimedAReplay = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: claimKey,
        executorId: codex.id,
        jobId: jobA.id,
        expectedRevision: jobA.revision,
        leaseMs: 30000,
        nowMs: 1000,
      })
    ).result;

    const overlapJob = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "claude-overlapping-file-task",
        requiredCapabilities: ["typescript"],
        requiredGrants: ["repo:write"],
        fileClaims: ["src/shared.ts"],
        dependencyDigest: depDigest,
        budgetLimit: 20,
      })
    ).result;
    const overlapCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: claude.id,
        jobId: overlapJob.id,
        expectedRevision: overlapJob.revision,
        nowMs: 2000,
      }),
    );

    const cpKey = crypto.randomUUID();
    const savedCheckpointA = (
      await fixture.sdk.call(ExecutorOperations.checkpoint, {
        requestKey: cpKey,
        jobId: claimedA.id,
        expectedRevision: claimedA.revision,
        leaseToken: claimedA.leaseToken ?? crypto.randomUUID(),
        checkpoint: "step-1-tests-green",
        leaseMs: 30000,
        nowMs: 5000,
      })
    ).result;
    const checkpointReplay = (
      await fixture.sdk.call(ExecutorOperations.checkpoint, {
        requestKey: cpKey,
        jobId: claimedA.id,
        expectedRevision: claimedA.revision,
        leaseToken: claimedA.leaseToken ?? crypto.randomUUID(),
        checkpoint: "step-1-tests-green",
        leaseMs: 30000,
        nowMs: 5000,
      })
    ).result;

    const codexOutput = runInjectedBackend(codex.backend, jobA.title);
    const completeKey = crypto.randomUUID();
    const completedA = (
      await fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: completeKey,
        jobId: savedCheckpointA.id,
        expectedRevision: savedCheckpointA.revision,
        leaseToken: savedCheckpointA.leaseToken ?? crypto.randomUUID(),
        candidateDigest: codexOutput.candidateDigest,
        currentDependencyDigest: depDigest,
        commandEvidence: codexOutput.commandEvidence,
        budgetUsed: 5,
        nowMs: 8000,
      })
    ).result;
    const completedAReplay = (
      await fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: completeKey,
        jobId: savedCheckpointA.id,
        expectedRevision: savedCheckpointA.revision,
        leaseToken: savedCheckpointA.leaseToken ?? crypto.randomUUID(),
        candidateDigest: codexOutput.candidateDigest,
        currentDependencyDigest: depDigest,
        commandEvidence: codexOutput.commandEvidence,
        budgetUsed: 5,
        nowMs: 8000,
      })
    ).result;

    const invalidationJob = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "claude-dependency-invalidation-task",
        requiredCapabilities: ["typescript"],
        requiredGrants: ["repo:write"],
        fileClaims: ["src/shared.ts"],
        dependencyDigest: depDigest,
        budgetLimit: 20,
      })
    ).result;
    const claudeClaimed = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: claude.id,
        jobId: invalidationJob.id,
        expectedRevision: invalidationJob.revision,
        leaseMs: 30000,
        nowMs: 9000,
      })
    ).result;
    const claudeOutput = runInjectedBackend(claude.backend, invalidationJob.title);
    const invalidated = (
      await fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: crypto.randomUUID(),
        jobId: claudeClaimed.id,
        expectedRevision: claudeClaimed.revision,
        leaseToken: claudeClaimed.leaseToken ?? crypto.randomUUID(),
        candidateDigest: claudeOutput.candidateDigest,
        currentDependencyDigest: digestOf("dependency-tree-v2-changed"),
        commandEvidence: claudeOutput.commandEvidence,
        budgetUsed: 4,
        nowMs: 10000,
      })
    ).result;

    const listed = (await fixture.sdk.call(ExecutorOperations.list, { limit: 20 })).result;
    return {
      codexReplayMatches: codexReplay.id === codex.id,
      codexUpdatedRev: codexUpdated.revision,
      absentState: absentJob.state,
      absentClaimCode,
      wrongTargetCode,
      jobAReplayMatches: jobAReplay.id === jobA.id,
      missingCapCode,
      claimedAReplayMatches: claimedAReplay.leaseToken === claimedA.leaseToken,
      overlapCode,
      checkpointText: savedCheckpointA.checkpoint,
      checkpointReplayMatches: checkpointReplay.revision === savedCheckpointA.revision,
      completedState: completedA.state,
      completedReviewValid: completedA.reviewValid,
      completedReplayMatches: completedAReplay.revision === completedA.revision,
      completedEvidenceCount: completedA.commandEvidence.length,
      invalidatedState: invalidated.state,
      invalidatedReviewValid: invalidated.reviewValid,
      invalidatedDigestPreserved: invalidated.candidateDigest === claudeOutput.candidateDigest,
      listedExecutors: listed.executors.length,
      listedJobs: listed.jobs.length,
    };
  });
}

export async function executorGuardsAndReconciliationJourney() {
  return usingDelivery(async (fixture) => {
    const depDigest = digestOf("dependency-tree-guard");
    const codex = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Codex Reconcile Runner",
        backend: ExecutorBackend.codex,
        capabilities: ["typescript"],
        grants: ["repo:write"],
      })
    ).result;
    const claude = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "Claude Failover Runner",
        backend: ExecutorBackend.claude,
        capabilities: ["typescript"],
        grants: ["repo:write"],
      })
    ).result;

    const staleJob = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "stale-lease-check",
        dependencyDigest: depDigest,
        budgetLimit: 10,
      })
    ).result;
    const staleClaim = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: staleJob.id,
        expectedRevision: staleJob.revision,
        leaseMs: 5000,
        nowMs: 1000,
      })
    ).result;
    const staleLeaseCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: crypto.randomUUID(),
        jobId: staleClaim.id,
        expectedRevision: staleClaim.revision,
        leaseToken: crypto.randomUUID(),
        candidateDigest: digestOf("bad-lease"),
        currentDependencyDigest: depDigest,
        budgetUsed: 1,
        nowMs: 2000,
      }),
    );

    const expiredJob = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "expired-lease-requeue",
        dependencyDigest: depDigest,
        budgetLimit: 10,
      })
    ).result;
    const expiredClaim = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: expiredJob.id,
        expectedRevision: expiredJob.revision,
        leaseMs: 5000,
        nowMs: 1000,
      })
    ).result;
    const expiredLeaseCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.checkpoint, {
        requestKey: crypto.randomUUID(),
        jobId: expiredClaim.id,
        expectedRevision: expiredClaim.revision,
        leaseToken: expiredClaim.leaseToken ?? crypto.randomUUID(),
        checkpoint: "too-late",
        nowMs: 7000,
      }),
    );

    const budgetJob = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "budget-limit-check",
        dependencyDigest: depDigest,
        budgetLimit: 3,
      })
    ).result;
    const budgetClaim = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: claude.id,
        jobId: budgetJob.id,
        expectedRevision: budgetJob.revision,
        leaseMs: 60000,
        nowMs: 1000,
      })
    ).result;
    const budgetCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: crypto.randomUUID(),
        jobId: budgetClaim.id,
        expectedRevision: budgetClaim.revision,
        leaseToken: budgetClaim.leaseToken ?? crypto.randomUUID(),
        candidateDigest: digestOf("over-budget"),
        currentDependencyDigest: depDigest,
        budgetUsed: 4,
        nowMs: 2000,
      }),
    );

    const requeueJob = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "requeue-failover-job",
        dependencyDigest: depDigest,
        budgetLimit: 10,
      })
    ).result;
    const requeueClaim = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: claude.id,
        jobId: requeueJob.id,
        expectedRevision: requeueJob.revision,
        leaseMs: 60000,
        nowMs: 1000,
      })
    ).result;

    const aliveHeartbeat = (
      await fixture.sdk.call(ExecutorOperations.reconcile, {
        requestKey: crypto.randomUUID(),
        executorId: claude.id,
        markOffline: false,
        nowMs: 2000,
      })
    ).result;

    const queuedForReconnect = (
      await fixture.sdk.call(ExecutorOperations.enqueue, {
        requestKey: crypto.randomUUID(),
        title: "queued-for-reconnect",
        targetExecutorId: codex.id,
        dependencyDigest: depDigest,
        budgetLimit: 10,
      })
    ).result;

    const shutdownKey = crypto.randomUUID();
    const shutdown = (
      await fixture.sdk.call(ExecutorOperations.reconcile, {
        requestKey: shutdownKey,
        executorId: codex.id,
        markOffline: true,
        nowMs: 3000,
      })
    ).result;
    const shutdownReplay = (
      await fixture.sdk.call(ExecutorOperations.reconcile, {
        requestKey: shutdownKey,
        executorId: codex.id,
        markOffline: true,
        nowMs: 3000,
      })
    ).result;

    const claudeExpireReconcile = (
      await fixture.sdk.call(ExecutorOperations.reconcile, {
        requestKey: crypto.randomUUID(),
        executorId: claude.id,
        markOffline: false,
        nowMs: 90000,
      })
    ).result;

    const codexReconnect = (
      await fixture.sdk.call(ExecutorOperations.reconcile, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        markOffline: false,
        nowMs: 91000,
      })
    ).result;

    const wrongRevCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: queuedForReconnect.id,
        expectedRevision: 99,
      }),
    );
    const wrongStateCompleteCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: crypto.randomUUID(),
        jobId: queuedForReconnect.id,
        expectedRevision: queuedForReconnect.revision,
        leaseToken: crypto.randomUUID(),
        candidateDigest: digestOf("never-claimed"),
        currentDependencyDigest: depDigest,
      }),
    );
    const missingExecutorCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.reconcile, {
        requestKey: crypto.randomUUID(),
        executorId: crypto.randomUUID(),
      }),
    );
    const missingJobCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: crypto.randomUUID(),
        expectedRevision: 1,
      }),
    );
    const digestMismatchCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.reconcile, {
        requestKey: shutdownKey,
        executorId: claude.id,
        markOffline: false,
      }),
    );

    const reassignedClaim = (
      await fixture.sdk.call(ExecutorOperations.claim, {
        requestKey: crypto.randomUUID(),
        executorId: codex.id,
        jobId: requeueJob.id,
        expectedRevision: requeueClaim.revision + 1,
        leaseMs: 30000,
        nowMs: 92000,
      })
    ).result;
    const staleOldHolderCode = await codeOf(
      fixture.sdk.call(ExecutorOperations.complete, {
        requestKey: crypto.randomUUID(),
        jobId: requeueJob.id,
        expectedRevision: reassignedClaim.revision,
        leaseToken: requeueClaim.leaseToken ?? crypto.randomUUID(),
        candidateDigest: digestOf("old-holder"),
        currentDependencyDigest: depDigest,
        budgetUsed: 1,
        nowMs: 93000,
      }),
    );

    return {
      staleLeaseCode,
      expiredLeaseCode,
      budgetCode,
      aliveUncertainCount: aliveHeartbeat.uncertainJobIds.length,
      aliveRequeuedCount: aliveHeartbeat.requeuedJobIds.length,
      shutdownStatus: shutdown.executor.status,
      shutdownUncertainCount: shutdown.uncertainJobIds.length,
      shutdownReplayMatches: shutdownReplay.executor.revision === shutdown.executor.revision,
      claudeRequeuedBudgetJob: claudeExpireReconcile.requeuedJobIds.includes(requeueJob.id),
      codexReconnectStatus: codexReconnect.executor.status,
      codexAvailableIncludesPinned: codexReconnect.availableQueuedJobIds.includes(
        queuedForReconnect.id,
      ),
      wrongRevCode,
      wrongStateCompleteCode,
      missingExecutorCode,
      missingJobCode,
      digestMismatchCode,
      reassignedToCodex: reassignedClaim.claimedByExecutorId === codex.id,
      staleOldHolderCode,
    };
  });
}
