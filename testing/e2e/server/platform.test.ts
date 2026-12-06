import { expect, test } from "bun:test";
import {
  asyncOperationAndControlManifestJourney,
  starterManifestLifecycleJourney,
} from "../../factories/platform.ts";

test("tracks bounded async operations without optional MCP extensions and derives complete live control manifest", async () => {
  const result = await asyncOperationAndControlManifestJourney();
  expect(result.manifestViewsCount).toBeGreaterThanOrEqual(20);
  expect(result.manifestIncludesExecutors).toBe(true);
  expect(result.manifestUnregisteredCount).toBe(0);
  expect(result.manifestOperationCount).toBeGreaterThanOrEqual(196);
  expect(result.startedReplayMatches).toBe(true);
  expect(result.oversizedCode).toBe("INVALID_INPUT");
  expect(result.runningReplayMatches).toBe(true);
  expect(result.polledState).toBe("succeeded");
  expect(result.polledProgress).toBe(100);
  expect(result.polledResultRef).toBe("artifact:report-1");
  expect(result.polledReconnect).toBe(true);
  expect(result.polledNoExtensionRequired).toBe(true);
  expect(result.terminalTransitionCode).toBe("REVISION_CONFLICT");
  expect(result.staleUpdateCode).toBe("REVISION_CONFLICT");
  expect(result.missingOpCode).toBe("NOT_FOUND");
  expect(result.outsiderStatusCode).toBe("ACCESS_DENIED");
}, 30000);

test("manages versioned starter manifests across install, upgrade, preserved edits, removal tombstones, and checked hard reset", async () => {
  const result = await starterManifestLifecycleJourney();
  expect(result.installedVersion).toBe(1);
  expect(result.syncReplayMatches).toBe(true);
  expect(result.repeatedStartupUnchanged).toBe(true);
  expect(result.cleanUpgradeBody).toBe("Canonical v2 body");
  expect(result.editReplayMatches).toBe(true);
  expect(result.preservedEditBody).toBe("Custom team workflow body");
  expect(result.preservedEditFlag).toBe(true);
  expect(result.preservedAvailableVersion).toBe(3);
  expect(result.removeReplayMatches).toBe(true);
  expect(result.editRemovedCode).toBe("REVISION_CONFLICT");
  expect(result.staysRemovedState).toBe("removed");
  expect(result.unconfirmedResetCode).toBe("REVISION_CONFLICT");
  expect(result.hardResetState).toBe("installed");
  expect(result.hardResetBody).toBe("Canonical v4 body");
  expect(result.hardResetVersion).toBe(4);
  expect(result.resetReplayMatches).toBe(true);
  expect(result.staleEditCode).toBe("REVISION_CONFLICT");
  expect(result.staleRemoveCode).toBe("REVISION_CONFLICT");
  expect(result.staleResetCode).toBe("REVISION_CONFLICT");
  expect(result.missingStarterCode).toBe("NOT_FOUND");
  expect(result.digestMismatchCode).toBe("REVISION_CONFLICT");
  expect(result.listedCount).toBe(2);
}, 30000);
