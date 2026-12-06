import { expect, test } from "bun:test";
import {
  extensionsLifecycleJourney,
  federationLifecycleJourney,
} from "../../factories/extensions-federation.ts";

test("delivers versioned extensions, collision and sandbox guards, privilege approval, and provider ingress", async () => {
  expect(await extensionsLifecycleJourney()).toEqual({
    incompatibleApi: "REVISION_CONFLICT",
    forbiddenCap: "ACCESS_DENIED",
    missingDep: "REVISION_CONFLICT",
    ghReplaySame: true,
    collisionNs: "REVISION_CONFLICT",
    collisionOp: "REVISION_CONFLICT",
    removeDependedOn: "REVISION_CONFLICT",
    unapprovedPriv: "ACCESS_DENIED",
    updatedVersion: "1.1.0",
    updReplaySame: true,
    staleUpdate: "REVISION_CONFLICT",
    staleRemove: "REVISION_CONFLICT",
    forgedCallback: "ACCESS_DENIED",
    unmappedUser: "ACCESS_DENIED",
    loopEvent: "ACCESS_DENIED",
    receiptAdmitted: true,
    receiptReplaySame: true,
    changedDelivery: "REVISION_CONFLICT",
    removedDepState: "removed",
    remDepReplaySame: true,
    removedGhState: "removed",
    ingressRemoved: "REVISION_CONFLICT",
    readMatches: true,
    listedCount: 2,
    missingRead: "NOT_FOUND",
    digestConflict: "REVISION_CONFLICT",
  });
});

test("delivers federated installations, fenced coordinator terms, privacy boundaries, quorum, and cross-network retraction", async () => {
  expect(await federationLifecycleJourney()).toEqual({
    badProto: "REVISION_CONFLICT",
    rootReplaySame: true,
    wrongOrgParent: "REVISION_CONFLICT",
    succeededTerm: 2,
    succeedReplaySame: true,
    staleTermSucceed: "REVISION_CONFLICT",
    partitionedWrite: "REVISION_CONFLICT",
    parentPrivateDenied: "ACCESS_DENIED",
    privateDepDenied: "ACCESS_DENIED",
    noQuorumDenied: "REVISION_CONFLICT",
    localPrivateOfflineOk: true,
    syncReplaySame: true,
    resumedCursor: 20,
    staleTermGraphUpdate: "REVISION_CONFLICT",
    retractStaleTerm: "REVISION_CONFLICT",
    retractedFlag: true,
    retReplaySame: true,
    updateAfterRetract: "REVISION_CONFLICT",
    leaveBlocked: "REVISION_CONFLICT",
    revokedState: "revoked",
    revokeReplaySame: true,
    revokedSync: "ACCESS_DENIED",
    revokedSucceed: "ACCESS_DENIED",
    listedNodes: 2,
    listedGraph: 2,
    missingNode: "NOT_FOUND",
    missingGraph: "NOT_FOUND",
    digestConflict: "REVISION_CONFLICT",
  });
});
