import { AsyncOpState, PlatformLimits, PlatformOperations } from "@titan/constants";
import { ApiErrorSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

export async function asyncOperationAndControlManifestJourney() {
  return usingDelivery(async (fixture) => {
    const manifest = (await fixture.sdk.call(PlatformOperations.controlManifest, {})).result;

    const startKey = crypto.randomUUID();
    const started = (
      await fixture.sdk.call(PlatformOperations.operationStart, {
        requestKey: startKey,
        operationType: "ingestion.batch",
        title: "Verify source-grounded batch",
        summary: "Queued for bounded async polling.",
      })
    ).result;
    const startedReplay = (
      await fixture.sdk.call(PlatformOperations.operationStart, {
        requestKey: startKey,
        operationType: "ingestion.batch",
        title: "Verify source-grounded batch",
        summary: "Queued for bounded async polling.",
      })
    ).result;

    const oversizedResponse = await fetch(
      new URL(`/api/v1/${PlatformOperations.operationStart}`, fixture.server.url),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestKey: crypto.randomUUID(),
          operationType: "ingestion.batch",
          title: "Oversized",
          summary: "x".repeat(PlatformLimits.maxPayloadBytes + 1),
        }),
      },
    );
    const oversizedCode = ApiErrorSchema.parse(await oversizedResponse.json()).error;

    const runningKey = crypto.randomUUID();
    const running = (
      await fixture.sdk.call(PlatformOperations.operationUpdate, {
        requestKey: runningKey,
        operationId: started.id,
        expectedRevision: started.revision,
        state: AsyncOpState.running,
        progressPercent: 50,
        summary: "Halfway through checks.",
      })
    ).result;
    const runningReplay = (
      await fixture.sdk.call(PlatformOperations.operationUpdate, {
        requestKey: runningKey,
        operationId: started.id,
        expectedRevision: started.revision,
        state: AsyncOpState.running,
        progressPercent: 50,
        summary: "Halfway through checks.",
      })
    ).result;

    const done = (
      await fixture.sdk.call(PlatformOperations.operationUpdate, {
        requestKey: crypto.randomUUID(),
        operationId: running.id,
        expectedRevision: running.revision,
        state: AsyncOpState.succeeded,
        progressPercent: 100,
        summary: "All checks passed.",
        resultRef: "artifact:report-1",
      })
    ).result;

    const terminalTransitionCode = await codeOf(
      fixture.sdk.call(PlatformOperations.operationUpdate, {
        requestKey: crypto.randomUUID(),
        operationId: done.id,
        expectedRevision: done.revision,
        state: AsyncOpState.running,
        progressPercent: 10,
        summary: "Illegal reopen after terminal state.",
      }),
    );
    const staleUpdateCode = await codeOf(
      fixture.sdk.call(PlatformOperations.operationUpdate, {
        requestKey: crypto.randomUUID(),
        operationId: done.id,
        expectedRevision: 1,
        state: AsyncOpState.failed,
        progressPercent: 0,
        summary: "Stale update.",
      }),
    );
    const missingOpCode = await codeOf(
      fixture.sdk.call(PlatformOperations.operationStatus, {
        operationId: crypto.randomUUID(),
      }),
    );
    const outsiderStatusCode = await codeOf(
      fixture.outsiderSdk.call(PlatformOperations.operationStatus, {
        operationId: done.id,
      }),
    );
    const polled = (
      await fixture.sdk.call(PlatformOperations.operationStatus, {
        operationId: done.id,
      })
    ).result;

    return {
      manifestViewsCount: manifest.dashboardViews.length,
      manifestIncludesExecutors: manifest.dashboardViews.includes("executors"),
      manifestUnregisteredCount: manifest.unregisteredSettings.length,
      manifestOperationCount: manifest.operationCount,
      startedReplayMatches: startedReplay.id === started.id,
      oversizedCode,
      runningReplayMatches: runningReplay.revision === running.revision,
      polledState: polled.state,
      polledProgress: polled.progressPercent,
      polledResultRef: polled.resultRef,
      polledReconnect: polled.reconnectSupported,
      polledNoExtensionRequired: polled.requiresMcpTasksExtension === false,
      terminalTransitionCode,
      staleUpdateCode,
      missingOpCode,
      outsiderStatusCode,
    };
  });
}

export async function starterManifestLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const syncKey = crypto.randomUUID();
    const installed = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: syncKey,
        starterKey: "starter-workflow-review",
        version: 1,
        title: "Code Review Starter",
        body: "Canonical v1 body",
      })
    ).result;
    const syncReplay = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: syncKey,
        starterKey: "starter-workflow-review",
        version: 1,
        title: "Code Review Starter",
        body: "Canonical v1 body",
      })
    ).result;
    const repeatedStartup = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        version: 1,
        title: "Code Review Starter",
        body: "Canonical v1 body",
      })
    ).result;
    const cleanUpgrade = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        version: 2,
        title: "Code Review Starter v2",
        body: "Canonical v2 body",
      })
    ).result;

    const editKey = crypto.randomUUID();
    const edited = (
      await fixture.sdk.call(PlatformOperations.starterEdit, {
        requestKey: editKey,
        starterKey: "starter-workflow-review",
        expectedRevision: cleanUpgrade.revision,
        body: "Custom team workflow body",
      })
    ).result;
    const editReplay = (
      await fixture.sdk.call(PlatformOperations.starterEdit, {
        requestKey: editKey,
        starterKey: "starter-workflow-review",
        expectedRevision: cleanUpgrade.revision,
        body: "Custom team workflow body",
      })
    ).result;

    const upgradePreservesEdit = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        version: 3,
        title: "Code Review Starter v3",
        body: "Canonical v3 body",
      })
    ).result;

    const removeKey = crypto.randomUUID();
    const removed = (
      await fixture.sdk.call(PlatformOperations.starterRemove, {
        requestKey: removeKey,
        starterKey: "starter-workflow-review",
        expectedRevision: upgradePreservesEdit.revision,
      })
    ).result;
    const removeReplay = (
      await fixture.sdk.call(PlatformOperations.starterRemove, {
        requestKey: removeKey,
        starterKey: "starter-workflow-review",
        expectedRevision: upgradePreservesEdit.revision,
      })
    ).result;
    const editRemovedCode = await codeOf(
      fixture.sdk.call(PlatformOperations.starterEdit, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        expectedRevision: removed.revision,
        body: "Should not edit removed starter",
      }),
    );

    const upgradeStaysRemoved = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        version: 4,
        title: "Code Review Starter v4",
        body: "Canonical v4 body",
      })
    ).result;

    const unconfirmedStarter = (
      await fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-unconfirmed-guard",
        version: 1,
        title: "Guard Starter",
        body: "Canonical guard body",
      })
    ).result;
    const unconfirmedResetCode = await codeOf(
      fixture.sdk.call(PlatformOperations.starterReset, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-unconfirmed-guard",
        expectedRevision: unconfirmedStarter.revision,
        confirmReset: false,
      }),
    );

    const resetKey = crypto.randomUUID();
    const hardReset = (
      await fixture.sdk.call(PlatformOperations.starterReset, {
        requestKey: resetKey,
        starterKey: "starter-workflow-review",
        expectedRevision: upgradeStaysRemoved.revision,
        confirmReset: true,
      })
    ).result;
    const resetReplay = (
      await fixture.sdk.call(PlatformOperations.starterReset, {
        requestKey: resetKey,
        starterKey: "starter-workflow-review",
        expectedRevision: upgradeStaysRemoved.revision,
        confirmReset: true,
      })
    ).result;

    const staleEditCode = await codeOf(
      fixture.sdk.call(PlatformOperations.starterEdit, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        expectedRevision: 1,
        body: "Stale edit",
      }),
    );
    const staleRemoveCode = await codeOf(
      fixture.sdk.call(PlatformOperations.starterRemove, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        expectedRevision: 1,
      }),
    );
    const staleResetCode = await codeOf(
      fixture.sdk.call(PlatformOperations.starterReset, {
        requestKey: crypto.randomUUID(),
        starterKey: "starter-workflow-review",
        expectedRevision: 1,
        confirmReset: true,
      }),
    );
    const missingStarterCode = await codeOf(
      fixture.sdk.call(PlatformOperations.starterRemove, {
        requestKey: crypto.randomUUID(),
        starterKey: "missing-starter",
        expectedRevision: 1,
      }),
    );
    const digestMismatchCode = await codeOf(
      fixture.sdk.call(PlatformOperations.starterSync, {
        requestKey: syncKey,
        starterKey: "different-key",
        version: 1,
        title: "Conflict",
        body: "Conflict body",
      }),
    );
    const listed = (await fixture.sdk.call(PlatformOperations.starterList, { limit: 20 })).result;

    return {
      installedVersion: installed.installedVersion,
      syncReplayMatches: syncReplay.revision === installed.revision,
      repeatedStartupUnchanged: repeatedStartup.revision === installed.revision,
      cleanUpgradeBody: cleanUpgrade.activeBody,
      editReplayMatches: editReplay.revision === edited.revision,
      preservedEditBody: upgradePreservesEdit.activeBody,
      preservedEditFlag: upgradePreservesEdit.preservedUserEdit,
      preservedAvailableVersion: upgradePreservesEdit.availableVersion,
      removeReplayMatches: removeReplay.revision === removed.revision,
      editRemovedCode,
      staysRemovedState: upgradeStaysRemoved.state,
      unconfirmedResetCode,
      hardResetState: hardReset.state,
      hardResetBody: hardReset.activeBody,
      hardResetVersion: hardReset.installedVersion,
      resetReplayMatches: resetReplay.revision === hardReset.revision,
      staleEditCode,
      staleRemoveCode,
      staleResetCode,
      missingStarterCode,
      digestMismatchCode,
      listedCount: listed.length,
    };
  });
}
