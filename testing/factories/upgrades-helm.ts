import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { UpgradeOperations, UpgradePhase } from "@titan/constants";
import { UpgradeResultSchema } from "@titan/types";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function sha(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

export async function helmChartStructureCheck() {
  const root = join(process.cwd(), "charts/titan");
  const chart = await readFile(join(root, "Chart.yaml"), "utf8");
  const values = await readFile(join(root, "values.yaml"), "utf8");
  const server = await readFile(join(root, "templates/deployment-titan.yaml"), "utf8");
  const postgres = await readFile(join(root, "templates/postgres.yaml"), "utf8");
  const services = await readFile(join(root, "templates/services.yaml"), "utf8");
  const combined = [chart, values, server, postgres, services].join("\n");
  return {
    chartV2: chart.includes("apiVersion: v2") && chart.includes("name: titan"),
    singleServerDeployment:
      server.includes("kind: Deployment") && server.includes("name: titan-server"),
    singlePostgresStatefulSet:
      postgres.includes("kind: StatefulSet") && postgres.includes("name: postgres"),
    nonRootContext: server.includes("runAsNonRoot:") && values.includes("runAsNonRoot: true"),
    persistentVolumes:
      postgres.includes("volumeClaimTemplates:") &&
      services.includes("kind: PersistentVolumeClaim"),
    noExtraServices:
      !combined.toLowerCase().includes("redis") &&
      !combined.toLowerCase().includes("rabbitmq") &&
      !combined.toLowerCase().includes("worker-deployment"),
  };
}

export async function rollingUpgradeLifecycleJourney() {
  return usingDelivery(async (fixture) => {
    const initial = (await fixture.sdk.call(UpgradeOperations.read, {})).result;
    const peerCheckDenied = await codeOf(
      fixture.peerSdk.call(UpgradeOperations.check, {
        requestKey: crypto.randomUUID(),
        feedReachable: true,
      }),
    );
    const failedFeedKey = crypto.randomUUID();
    const failedFeed = (
      await fixture.sdk.call(UpgradeOperations.check, {
        requestKey: failedFeedKey,
        feedReachable: false,
      })
    ).result;
    const failedFeedReplay = (
      await fixture.sdk.call(UpgradeOperations.check, {
        requestKey: failedFeedKey,
        feedReachable: false,
      })
    ).result;
    const validDigest = sha("titan-v2-release-0.3.0");
    const tamperedSig = await codeOf(
      fixture.sdk.call(UpgradeOperations.check, {
        requestKey: crypto.randomUUID(),
        feedReachable: true,
        expectedDigest: validDigest,
        candidate: {
          version: "0.3.0",
          digest: validDigest,
          architecture: "x64",
          minSchemaVersion: 17,
          releaseNotes: "Tampered release",
          signatureValid: false,
        },
      }),
    );
    const badSchema = await codeOf(
      fixture.sdk.call(UpgradeOperations.check, {
        requestKey: crypto.randomUUID(),
        feedReachable: true,
        candidate: {
          version: "0.3.0",
          digest: validDigest,
          architecture: "x64",
          minSchemaVersion: 99,
          releaseNotes: "Incompatible schema",
          signatureValid: true,
        },
      }),
    );
    const checkKey = crypto.randomUUID();
    const checkArgs = {
      requestKey: checkKey,
      feedReachable: true,
      expectedDigest: validDigest,
      candidate: {
        version: "0.3.0",
        digest: validDigest,
        architecture: "x64",
        minSchemaVersion: 17,
        releaseNotes: "Verified rolling release 0.3.0",
        signatureValid: true,
      },
    };
    const checkedReply = await fixture.client.callTool({
      name: "upgrades_check",
      arguments: checkArgs,
    });
    const checked = UpgradeResultSchema.parse(checkedReply.structuredContent).result;
    const checkReplay = (await fixture.sdk.call(UpgradeOperations.check, checkArgs)).result;
    const autoDisabledBlocked = await codeOf(
      fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: checked.revision,
        nextPhase: UpgradePhase.draining,
        reason: "Automatic rollout attempt",
        triggeredByAutomation: true,
      }),
    );
    const dockerSocketBlocked = await codeOf(
      fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: checked.revision,
        nextPhase: UpgradePhase.draining,
        reason: "Docker socket attempt",
        requestsHostDockerSocket: true,
      }),
    );
    const arbitraryCmdBlocked = await codeOf(
      fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: checked.revision,
        nextPhase: UpgradePhase.draining,
        reason: "Shell attempt",
        arbitraryCommand: "rm -rf /",
      }),
    );
    const migrateBeforeBackup = await codeOf(
      fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: checked.revision,
        nextPhase: UpgradePhase.migrated,
        reason: "Skip backup",
      }),
    );
    const polKey = crypto.randomUUID();
    const polArgs = {
      requestKey: polKey,
      expectedRevision: checked.revision,
      autoUpgrade: true,
    };
    const policyOn = (await fixture.sdk.call(UpgradeOperations.policy, polArgs)).result;
    const polReplay = (await fixture.sdk.call(UpgradeOperations.policy, polArgs)).result;
    const stalePolicy = await codeOf(
      fixture.sdk.call(UpgradeOperations.policy, {
        requestKey: crypto.randomUUID(),
        expectedRevision: 1,
        autoUpgrade: false,
      }),
    );
    const drainKey = crypto.randomUUID();
    const drainArgs = {
      requestKey: drainKey,
      expectedRevision: policyOn.revision,
      nextPhase: UpgradePhase.draining,
      reason: "Drain active work",
      triggeredByAutomation: true,
    };
    const drained = (await fixture.sdk.call(UpgradeOperations.run, drainArgs)).result;
    const drainReplay = (await fixture.sdk.call(UpgradeOperations.run, drainArgs)).result;
    const backedUp = (
      await fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: drained.revision,
        nextPhase: UpgradePhase.backedUp,
        reason: "PostgreSQL and artifact backup verified",
      })
    ).result;
    const migrated = (
      await fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: backedUp.revision,
        nextPhase: UpgradePhase.migrated,
        reason: "Migrations applied",
      })
    ).result;
    const verified = (
      await fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: migrated.revision,
        nextPhase: UpgradePhase.verified,
        reason: "Health checks passed",
      })
    ).result;
    const staleRun = await codeOf(
      fixture.sdk.call(UpgradeOperations.run, {
        requestKey: crypto.randomUUID(),
        expectedRevision: 1,
        nextPhase: UpgradePhase.rolledBack,
        reason: "Stale rollback",
      }),
    );
    const digestConflict = await codeOf(
      fixture.sdk.call(UpgradeOperations.policy, { ...polArgs, autoUpgrade: false }),
    );
    return {
      initialAutoDisabled: !initial.autoUpgrade,
      peerCheckDenied,
      failedFeedStatus: failedFeed.feedStatus,
      failedFeedReplaySame: failedFeedReplay.revision === failedFeed.revision,
      tamperedSig,
      badSchema,
      checkReplaySame: checkReplay.revision === checked.revision,
      autoDisabledBlocked,
      dockerSocketBlocked,
      arbitraryCmdBlocked,
      migrateBeforeBackup,
      polReplaySame: polReplay.revision === policyOn.revision,
      stalePolicy,
      drainReplaySame: drainReplay.revision === drained.revision,
      backupTaken: backedUp.backupTaken,
      finalVersion: verified.currentVersion,
      finalPhase: verified.activePhase,
      journalEntries: verified.journal.length,
      staleRun,
      digestConflict,
    };
  });
}
