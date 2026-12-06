import { expect, test } from "bun:test";
import {
  componentParityAcrossAllInterfacesJourney,
  dashboardScopedViewsAndLifecycleControlsJourney,
} from "../../factories/dashboard-parity.ts";

test("drives working dashboard lifecycle forms with MCP/SDK parity, foreign deep-link denial, and honest unverified state", async () => {
  const result = await dashboardScopedViewsAndLifecycleControlsJourney();
  expect(result.allFormsRedirected).toBe(true);
  expect(result.foreignOriginStatus).toBe(403);
  expect(result.foreignCampaignStatus).toBe(404);
  expect(result.foreignBoardStatus).toBe(404);
  expect(result.ingestionHonestNotAccepted).toBe(true);
  expect(result.mcpAndSdkSpecsMatch).toBe(true);
  expect(result.mcpSeesDashboardAutomation).toBe(true);
  expect(result.dashboardShowsSteeringAndCampaign).toBe(true);
  expect(result.staleSpecCode).toBe("REVISION_CONFLICT");
}, 30000);

test("proves component configuration and discovery parity across API, MCP, SDK, and dashboard", async () => {
  const result = await componentParityAcrossAllInterfacesJourney();
  expect(result.apiStatus).toBe(200);
  expect(result.dashboardStatus).toBe(200);
  expect(result.dashboardShowsComponent).toBe(true);
  expect(result.sdkAndMcpRoutesAgree).toBe(true);
}, 30000);
