import { expect, test } from "bun:test";
import {
  helmChartStructureCheck,
  rollingUpgradeLifecycleJourney,
} from "../../factories/upgrades-helm.ts";

test("delivers single-server and PostgreSQL Helm chart without extra services", async () => {
  expect(await helmChartStructureCheck()).toEqual({
    chartV2: true,
    singleServerDeployment: true,
    singlePostgresStatefulSet: true,
    nonRootContext: true,
    persistentVolumes: true,
    noExtraServices: true,
  });
});

test("delivers trusted feed verification, opt-in upgrade policy, backup-gated journal, and safety guards", async () => {
  expect(await rollingUpgradeLifecycleJourney()).toEqual({
    initialAutoDisabled: true,
    peerCheckDenied: "ACCESS_DENIED",
    failedFeedStatus: "failed",
    failedFeedReplaySame: true,
    tamperedSig: "REVISION_CONFLICT",
    badSchema: "REVISION_CONFLICT",
    checkReplaySame: true,
    autoDisabledBlocked: "REVISION_CONFLICT",
    dockerSocketBlocked: "ACCESS_DENIED",
    arbitraryCmdBlocked: "ACCESS_DENIED",
    migrateBeforeBackup: "REVISION_CONFLICT",
    polReplaySame: true,
    stalePolicy: "REVISION_CONFLICT",
    drainReplaySame: true,
    backupTaken: true,
    finalVersion: "0.3.0",
    finalPhase: "verified",
    journalEntries: 4,
    staleRun: "REVISION_CONFLICT",
    digestConflict: "REVISION_CONFLICT",
  });
});
