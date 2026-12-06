import { expect, test } from "bun:test";
import {
  wave10DocsAuthoringAndBoundaryTracesJourney,
  wave10PrivateExtensionAndCrossTitanTurnsJourney,
} from "../../factories/wave10-delivery.ts";

test("rejects unsafe numeric boundaries and verifies documentation authoring, preview, event stream, and proof-gated publication", async () => {
  const result = await wave10DocsAuthoringAndBoundaryTracesJourney();
  expect(result.invalidNumbersRejected).toBe(true);
  expect(result.previewRendered).toBe(true);
  expect(result.staleEditCode).toBe("REVISION_CONFLICT");
  expect(result.blockedDocPublishCode).toBe("REVISION_CONFLICT");
  expect(result.publishedDocRevision).toBe(1);
  expect(result.docsPageStatus).toBe(200);
  expect(result.docEventRetained).toBe(true);
}, 30000);

test("proves private extension starter lifecycle, cross-Titan planned turns with late-settlement refusal, and cancel-vs-result trace fence", async () => {
  const result = await wave10PrivateExtensionAndCrossTitanTurnsJourney();
  expect(result.starterSynced).toBe(true);
  expect(result.extLifecycleComplete).toBe(true);
  expect(result.crossTitanLinked).toBe(true);
  expect(result.demandReleasedState).toBe("published");
  expect(result.lateSettlementCode).toBe("REVISION_CONFLICT");
  expect(result.cancelledState).toBe("cancelled");
  expect(result.lateFinishAfterCancelCode).toBe("REVISION_CONFLICT");
}, 30000);
