import { expect, test } from "bun:test";
import { stageGuide } from "../../factories/documentation.ts";
import {
  runThreeLiveTitansFederationE2E,
  runThreePersonChallengedMultiplayerE2E,
} from "../../factories/live-federation-e2e.ts";

test("replicates shared graph records across 3 live Titan servers over HTTP/MCP without leaking private records", async () => {
  const result = await runThreeLiveTitansFederationE2E();
  expect(result.threeDistinctPorts).toBe(true);
  expect(result.repHostedReplicated).toBe(1);
  expect(result.repHostedSkippedPrivate).toBe(1);
  expect(result.repHostedTraceparent).toBe(
    "00-abcdef0123456789abcdef0123456789-1122334455667788-01",
  );
  expect(result.repLocalReplicated).toBe(1);
  expect(result.repLocalSkippedPrivate).toBe(1);
  expect(result.hostedSharedTitles).toEqual(["Shared architecture specification"]);
  expect(result.localSharedTitles).toEqual(["Shared architecture specification"]);
  expect(result.hostedHasPrivateLeak).toBe(false);
  expect(result.localHasPrivateLeak).toBe(false);
  expect(result.hostedDashboardShowsShared).toBe(true);
  expect(result.staleRejectedCount).toBe(1);
  expect(result.missingNodeRejected).toBe(true);
  expect(result.revokedRejected).toBe(true);
}, 30000);

test("enforces multiplayer board revision guards, outsider isolation, and independent challenger reviews", async () => {
  const result = await runThreePersonChallengedMultiplayerE2E();
  expect(result.boardRevision).toBe(3);
  expect(result.boardEntries).toBe(2);
  expect(result.staleBoardRejected).toBe(true);
  expect(result.outsiderBoardRejected).toBe(true);
  expect(result.selfChallengeRejected).toBe(true);
  expect(result.finalRunState).toBe("accepted");
}, 30000);

test("stages the multiplayer and federation guide", async () => {
  await stageGuide("multiplayer-and-federation", [
    "Verified live HTTP/MCP federation across 3 independent running Titan servers with W3C traceparent headers, strict private-record isolation, stale-term fencing after succession, and link revocation.",
    "Verified multi-person Problem Board collaboration, outsider isolation, refusal of author self-approval, and independent challenger acceptance.",
  ]);
});
