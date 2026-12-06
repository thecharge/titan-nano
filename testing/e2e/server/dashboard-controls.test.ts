import { expect, test } from "bun:test";
import {
  runDashboardAutomationsJourney,
  runDashboardCampaignsSpecsAndAboutJourney,
  runDashboardOperationsAndFederationJourney,
} from "../../factories/dashboard-controls-e2e.ts";
import { stageGuide } from "../../factories/documentation.ts";

test("exercises full interactive Automations, Schedules, Previews, Signals, and Emulation in the dashboard", async () => {
  const result = await runDashboardAutomationsJourney();
  expect(result.overviewHasDiagram).toBe(true);
  expect(result.overviewHasVersionBadge).toBe(true);
  expect(result.statuses.every((code) => code === 303)).toBe(true);
  expect(result.hasSchedulePreview).toBe(true);
  expect(result.hasMockedEmailRun).toBe(true);
  expect(result.hasBackLink).toBe(true);
  expect(result.hasNextPageLink).toBe(true);
  await stageGuide("automations-and-schedules", [
    "Verified cron, interval, and one-shot schedules with live local and UTC previews in the dashboard.",
    "Verified mocked email and harness-job trigger signals, isolated emulation, and pagination.",
  ]);
}, 25000);

test("exercises interactive Problem Boards, Adapters, Executors, Recovery DLQ, Organizations, and MCP Federation in the dashboard", async () => {
  const result = await runDashboardOperationsAndFederationJourney();
  expect(result.statuses.every((code) => code === 303)).toBe(true);
  expect(result.boardHasReviewer).toBe(true);
  expect(result.adapterRevokedVisible).toBe(true);
  expect(result.executorVisible).toBe(true);
  expect(result.dlqSucceededVisible).toBe(true);
  expect(result.orgVisible).toBe(true);
  expect(result.federationNodesVisible).toBe(true);
  expect(result.federationGraphVisible).toBe(true);
  expect(result.federationHasDatalist).toBe(true);
}, 25000);

test("exercises interactive Campaigns, Specifications, Backlog Dispatch, and Live About Telemetry", async () => {
  const result = await runDashboardCampaignsSpecsAndAboutJourney();
  expect(result.statuses.every((code) => code === 303)).toBe(true);
  expect(result.campaignPausedVisible).toBe(true);
  expect(result.specBacklogCompletedVisible).toBe(true);
  expect(result.aboutHasLiveTelemetry).toBe(true);
}, 25000);
