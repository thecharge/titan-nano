import { expect, test } from "bun:test";
import {
  wave13DomainGuidesAndControlManifestJourney,
  wave13ThreePersonTutorialAndHarnessTraceJourney,
} from "../../factories/wave13-guides.ts";

test("completes three-person challenged tutorial, records scrubbed harness trace with contract guard, and stages checked tutorial guide", async () => {
  const result = await wave13ThreePersonTutorialAndHarnessTraceJourney();
  expect(result.challengerRegistered).toBe(true);
  expect(result.challengeRecorded).toBe(true);
  expect(result.finalArbitratedState).toBe("accepted");
  expect(result.scrubbedTraceClean).toBe(true);
  expect(result.staleReplayCode).toBe("REVISION_CONFLICT");
}, 30000);

test("generates checked plain-language domain guides from the live registry and verifies dashboard control manifest parity", async () => {
  const result = await wave13DomainGuidesAndControlManifestJourney();
  expect(result.operationCount).toBeGreaterThanOrEqual(200);
  expect(result.viewCount).toBe(21);
  expect(result.unregisteredSettings).toBe(0);
  expect(result.generatedGuides).toBe(7);
  expect(result.okPages).toBe(5);
}, 30000);
