import { expect, test } from "bun:test";
import { automationPermissionsAndInterfaceParityJourney } from "../../factories/automation-parity.ts";

test("enforces approved grants, refuses hostile email instructions and loops, and proves automation API/OpenAPI/MCP/SDK parity across feature switches", async () => {
  const result = await automationPermissionsAndInterfaceParityJourney();
  expect(result.approvedRunId).toMatch(/^[a-f0-9-]{36}$/);
  expect(result.revokedGrantCode).toBe("ACCESS_DENIED");
  expect(result.hostileEmailCode).toBe("ACCESS_DENIED");
  expect(result.recursiveLoopStopped).toBe(true);
  expect(result.openApiListsAutomations).toBe(true);
  expect(result.apiAndMcpListsMatch).toBe(true);
  expect(result.runsPreservedAfterFeatureSwitch).toBe(true);
}, 30000);
