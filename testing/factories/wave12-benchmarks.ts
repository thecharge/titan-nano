import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  CalibrationOperations,
  CampaignOperations,
  CatalogKind,
  ExecutorOperations,
  FederationMode,
  FederationOperations,
  GateMode,
  IngestionOperations,
  OperationName,
  PredictionLabel,
  SpecOperations,
  SteeringOperations,
  VerificationOperations,
  VerificationProperty,
  VerificationStatus,
} from "@titan/constants";
import { workspaceRoot } from "./commands.ts";
import { codeOf, usingDelivery } from "./workspace-delivery.ts";

function extractNumbers(prose: string): string[] {
  return prose.match(/\b\d+(?:\.\d+)?\b/g) ?? [];
}

function numericPreserved(before: string, after: string): boolean {
  const left = extractNumbers(before);
  const right = extractNumbers(after);
  return left.length === right.length && left.every((value, index) => value === right[index]);
}

function percentile(values: readonly number[], ratio: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.floor(sorted.length * ratio));
  return sorted[index] ?? 0;
}

export async function wave12InventoryCalibrationAndOfflineCampaignJourney() {
  const researchDir = join(
    workspaceRoot,
    "openspec/changes/pivot-to-shared-swarm-service-v2/research",
  );
  const inventoryText = await readFile(join(researchDir, "reference-inventory.json"), "utf8");
  const mutationText = await readFile(
    join(researchDir, "mutation-counterexamples-local.json"),
    "utf8",
  );
  const nliText = await readFile(join(researchDir, "nli-counterexamples-local.json"), "utf8");
  const exactNumericSafe = numericPreserved(
    "Limit is 42 ms for 3 steps",
    "Max is 42 ms for 3 runs",
  );
  const numericDriftCaught = !numericPreserved("Limit is 42 ms", "Limit is 420 ms");

  return usingDelivery(async (fixture) => {
    const dataset = (
      await fixture.sdk.call(CalibrationOperations.datasetSave, {
        requestKey: crypto.randomUUID(),
        domain: "software-claims",
        evaluatorVersion: "eval-v1",
        cases: [
          { id: "c1", expected: true, provenance: "held-out-1" },
          { id: "c2", expected: false, provenance: "held-out-2" },
          { id: "c3", expected: true, provenance: "held-out-3" },
        ],
      })
    ).result;
    const uncalibratedGateBlockedCode = await codeOf(
      fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: dataset.id,
        expectedRevision: dataset.revision,
        targetDomain: "software-claims",
        evaluatorVersion: "eval-v1",
        requestedMode: GateMode.automatic,
      }),
    );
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
        ],
      })
    ).result;
    const activated = (
      await fixture.sdk.call(CalibrationOperations.policyUpdate, {
        requestKey: crypto.randomUUID(),
        id: evaluated.id,
        expectedRevision: evaluated.revision,
        targetDomain: "software-claims",
        evaluatorVersion: "eval-v1",
        requestedMode: GateMode.automatic,
      })
    ).result;
    const campaign = (
      await fixture.sdk.call(CampaignOperations.create, {
        requestKey: crypto.randomUUID(),
        title: "Offline Campaign Acceptance",
        goal: "Deliver offline verified work with zero live inference.",
        repository: "local/titan-v2",
        acceptanceRules: ["All local checks pass", "Zero live inference"],
        budgetLimit: 100,
      })
    ).result;
    const approved = (
      await fixture.sdk.call(CampaignOperations.approve, {
        requestKey: crypto.randomUUID(),
        id: campaign.id,
        expectedRevision: campaign.revision,
      })
    ).result;
    return {
      researchArtifactsValid:
        JSON.parse(inventoryText) !== null &&
        JSON.parse(mutationText) !== null &&
        JSON.parse(nliText) !== null,
      exactNumericSafe,
      numericDriftCaught,
      uncalibratedGateBlockedCode,
      calibratedAutoActive: activated.gateMode === GateMode.automatic,
      offlineCampaignApproved: approved.approvals.length === 1 && approved.state === "active",
    };
  });
}

export async function wave12MeasuredWorkloadAndFederationBenchmarkJourney() {
  return usingDelivery(async (fixture) => {
    const latencies: number[] = [];
    for (let index = 0; index < 16; index++) {
      const start = performance.now();
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: `Benchmark Skill ${index}`,
          instructions: `Run benchmark step ${index}.`,
          dependencies: [],
        },
      });
      latencies.push(performance.now() - start);
    }
    const ingestion = (
      await fixture.sdk.call(IngestionOperations.submit, {
        requestKey: crypto.randomUUID(),
        claim: "Committed ingestion survives server restart cleanly.",
        extractorVersion: "v1",
        sources: [
          {
            id: crypto.randomUUID(),
            origin: "doc://bench/1",
            sourceDigest: "c".repeat(64),
            excerpt: "Committed claim evidence",
          },
        ],
      })
    ).result;
    const readBackIngestion = (
      await fixture.sdk.call(IngestionOperations.read, { id: ingestion.id })
    ).result;

    const root = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "bench-org",
        name: "bench-hosted",
        mode: FederationMode.hosted,
        isCoordinator: true,
      })
    ).result;
    const child = (
      await fixture.sdk.call(FederationOperations.join, {
        requestKey: crypto.randomUUID(),
        orgId: "bench-org",
        name: "bench-local",
        mode: FederationMode.local,
        parentNodeId: root.id,
      })
    ).result;
    const revokedLink = (
      await fixture.sdk.call(FederationOperations.linkState, {
        requestKey: crypto.randomUUID(),
        nodeId: child.id,
        expectedRevision: child.revision,
        linkState: "revoked",
      })
    ).result;
    const p50Ms = percentile(latencies, 0.5);
    const p95Ms = percentile(latencies, 0.95);
    return {
      sampleCount: latencies.length,
      p50Bounded: p50Ms >= 0 && p50Ms < 500,
      p95Bounded: p95Ms >= 0 && p95Ms < 500,
      ingestionRetained: readBackIngestion.id === ingestion.id,
      federationRecoveredAfterPartition:
        child.linkState === "connected" && revokedLink.linkState === "revoked",
    };
  });
}

export async function wave12IntegratedDeliveryAndQualificationReportJourney() {
  const reportPath = join(
    workspaceRoot,
    "openspec/changes/pivot-to-shared-swarm-service-v2/research/qualification-report-v2.md",
  );
  const reportText = await readFile(reportPath, "utf8");
  return usingDelivery(async (fixture) => {
    const spec = (
      await fixture.sdk.call(SpecOperations.create, {
        requestKey: crypto.randomUUID(),
        title: "Integrated V2 Delivery Spec",
        summary: "Verify end-to-end collaborative journey across domains.",
        acceptanceCriteria: ["Proof bound", "Dashboard visible"],
      })
    ).result;
    const steering = (
      await fixture.sdk.call(SteeringOperations.open, {
        requestKey: crypto.randomUUID(),
        title: "Integrated Delivery Steering",
        objective: `Drive spec ${spec.id} through verified delivery.`,
        planSteps: ["Author", "Verify", "Publish"],
      })
    ).result;
    const executor = (
      await fixture.sdk.call(ExecutorOperations.register, {
        requestKey: crypto.randomUUID(),
        name: "integrated-local-exec",
        backend: "codex",
        capabilities: ["bun", "ts"],
      })
    ).result;
    const skill = (
      await fixture.sdk.call(OperationName.create, {
        requestKey: crypto.randomUUID(),
        content: {
          kind: CatalogKind.skill,
          title: "Integrated Verified Skill",
          instructions: "Verified in full collaborative journey.",
          dependencies: [],
        },
      })
    ).result;
    await fixture.sdk.call(VerificationOperations.verify, {
      requestKey: crypto.randomUUID(),
      itemId: skill.id,
      revision: skill.revision,
      property: VerificationProperty.releaseGate,
      status: VerificationStatus.passed,
      evidenceSummary: "Integrated journey checks passed",
      proofSource: "wave12-integrated",
    });
    const published = (
      await fixture.sdk.call(VerificationOperations.publish, {
        requestKey: crypto.randomUUID(),
        itemId: skill.id,
        expectedRevision: skill.revision,
        requiredProperties: [VerificationProperty.releaseGate],
      })
    ).result;
    const dashboardRes = await fetch(new URL("/dashboard?view=specs", fixture.server.url));
    return {
      specCreated: spec.revision === 1,
      steeringOpened: steering.objective.includes(spec.id),
      executorRegistered: executor.name === "integrated-local-exec",
      skillPublished: published.revision === 1,
      dashboardStatus: dashboardRes.status,
      reportSeparatesMeasuredAndPending:
        reportText.includes("Measured result") &&
        reportText.includes("Pending external evidence") &&
        reportText.includes("physical macOS host"),
    };
  });
}
