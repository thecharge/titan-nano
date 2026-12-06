import { expect, test } from "bun:test";
import {
  wave12IntegratedDeliveryAndQualificationReportJourney,
  wave12InventoryCalibrationAndOfflineCampaignJourney,
  wave12MeasuredWorkloadAndFederationBenchmarkJourney,
} from "../../factories/wave12-benchmarks.ts";

test("verifies baseline inventory, exact numeric prose checks, held-out calibration gating, and offline campaign acceptance", async () => {
  const result = await wave12InventoryCalibrationAndOfflineCampaignJourney();
  expect(result.researchArtifactsValid).toBe(true);
  expect(result.exactNumericSafe).toBe(true);
  expect(result.numericDriftCaught).toBe(true);
  expect(result.uncalibratedGateBlockedCode).toBe("REVISION_CONFLICT");
  expect(result.calibratedAutoActive).toBe(true);
  expect(result.offlineCampaignApproved).toBe(true);
}, 30000);

test("measures local workload p50/p95 latency bounds, ingestion retention, and multi-node federation partition recovery", async () => {
  const result = await wave12MeasuredWorkloadAndFederationBenchmarkJourney();
  expect(result.sampleCount).toBe(16);
  expect(result.p50Bounded).toBe(true);
  expect(result.p95Bounded).toBe(true);
  expect(result.ingestionRetained).toBe(true);
  expect(result.federationRecoveredAfterPartition).toBe(true);
}, 30000);

test("completes integrated cross-domain collaborative journey and verifies honest compliance and fitness report", async () => {
  const result = await wave12IntegratedDeliveryAndQualificationReportJourney();
  expect(result.specCreated).toBe(true);
  expect(result.steeringOpened).toBe(true);
  expect(result.executorRegistered).toBe(true);
  expect(result.skillPublished).toBe(true);
  expect(result.dashboardStatus).toBe(200);
  expect(result.reportSeparatesMeasuredAndPending).toBe(true);
}, 30000);
