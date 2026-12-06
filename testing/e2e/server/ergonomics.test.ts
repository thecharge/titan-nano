import { expect, test } from "bun:test";
import { agentSchemaDiscoveryAndDashboardViewsJourney } from "../../factories/ergonomics.ts";

test("introspects live domain and operation schemas and renders accessible Wave 3 dashboard views with redacted secrets", async () => {
  const result = await agentSchemaDiscoveryAndDashboardViewsJourney();
  expect(result.totalOperations).toBeGreaterThanOrEqual(187);
  expect(result.domainCount).toBeGreaterThanOrEqual(20);
  expect(result.overviewContractsCount).toBe(0);
  expect(result.backlogRequiredFields).toContain("grantPresent");
  expect(result.backlogRequiredFields).toContain("complete");
  expect(result.aboutRequiredCount).toBe(0);
  expect(result.boardContractCount).toBe(4);
  expect(result.unknownOpCode).toBe("NOT_FOUND");
  expect(result.emptyExecutorsHasNotice).toBe(true);
  expect(result.emptyReliabilityHasNotice).toBe(true);
  expect(result.emptyAdaptersHasNotice).toBe(true);
  expect(result.emptyOrgsHasNotice).toBe(true);
  expect(result.executorsHtmlShowsBoth).toBe(true);
  expect(result.reliabilityHtmlShowsAll).toBe(true);
  expect(result.adaptersHtmlShowsAndRedacts).toBe(true);
  expect(result.orgsHtmlShowsAll).toBe(true);
  expect(result.orgListCount).toBe(2);
}, 30000);
